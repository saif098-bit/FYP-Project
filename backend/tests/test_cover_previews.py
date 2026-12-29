from datetime import datetime, timedelta, timezone
import unittest
from unittest.mock import patch
from types import SimpleNamespace
import uuid

from fastapi import Response
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session

from app.database import Base
from app.models import Story
from app.generation_models import StoryAsset, GenerationJob
from app import cloud_media
from app.routers.library import get_experience, list_history
from app.routers.stories import list_stories


class CoverTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        Base.metadata.create_all(engine)
        self.db = Session(engine, expire_on_commit=False)
        self.addCleanup(engine.dispose)
        self.addCleanup(self.db.close)
        self.user = SimpleNamespace(id=uuid.uuid4())
        self.story = self.new_story(self.user.id)
        self.new_story(uuid.uuid4())
        self.calls = []
        event.listen(engine, "before_cursor_execute", lambda *args: self.calls.append(args[2]))
        cloud_media._preview_link.cache_clear()
        self.addCleanup(cloud_media._preview_link.cache_clear)

    def new_story(self, owner):
        s = Story(user_id=owner, title="Paper bridge", topic="Shapes", age_group="7-11", status="completed")
        self.db.add(s)
        self.db.flush()
        j = GenerationJob(story_id=s.id, user_id=owner, status="completed")
        self.db.add(j)
        self.db.flush()
        for i in (2, 1):
            self.db.add(StoryAsset(story_id=s.id, job_id=j.id, user_id=owner, kind="scene_image",
                                   page_index=i, size_bytes=500, content_type="image/jpeg",
                                   rel_path=f"r2/{owner}/{s.id}/{j.id}/{i}.jpg"))
        self.db.commit()
        return s

    @patch.object(cloud_media, "bucket", "private")
    @patch.object(cloud_media, "client")
    def test_one_query_and_same_owner_cover_across_pages(self, client):
        sign = client.return_value.generate_presigned_url
        sign.return_value = "https://example.invalid/temporary"
        response = Response()
        page = list_stories(response, 100, self.user, self.db)
        self.assertEqual(len(self.calls), 1)
        self.assertEqual(page.total, 1)
        self.assertIn("no-store", response.headers["Cache-Control"])
        item = page.items[0]
        self.assertEqual(item.id, self.story.id)
        self.assertTrue(item.cover_url.endswith("scene_image?index=1"))
        self.assertEqual(item.cover_preview_url, sign.return_value)
        history = list_history(Response(), 12, 0, self.user, self.db)
        view = get_experience(str(item.id), Response(), self.user, self.db)
        self.assertEqual(history.items[0].cover_preview_url, item.cover_preview_url)
        self.assertEqual(view.cover_preview_url, item.cover_preview_url)
        self.assertEqual(view.curious_image_url, item.cover_url)
        self.assertIn(str(self.user.id), sign.call_args.kwargs["Params"]["Key"])
        self.assertEqual(sign.call_args.kwargs["ExpiresIn"], 600)

    def test_missing_latest_cover_never_reuses_an_old_job(self):
        self.db.add(GenerationJob(user_id=self.user.id, story_id=self.story.id, status="completed",
                                  created_at=datetime.now(timezone.utc) + timedelta(days=1)))
        self.db.commit()
        self.assertIsNone(list_stories(Response(), 3, self.user, self.db).items[0].cover_url)

    @patch.object(cloud_media, "bucket", "private")
    @patch.object(cloud_media, "client", side_effect=RuntimeError)
    def test_local_cover_and_signing_fallback(self, client):
        item = list_stories(Response(), 3, self.user, self.db).items[0]
        self.assertIsNone(item.cover_preview_url)
        self.assertTrue(item.cover_url.startswith("/api/"))
        client.assert_called_once()
        self.db.query(StoryAsset).update({"rel_path": "local.jpg"})
        self.db.commit()
        self.assertIsNone(list_stories(Response(), 3, self.user, self.db).items[0].cover_preview_url)
        client.assert_called_once()
