import unittest
from unittest.mock import MagicMock, patch
from types import SimpleNamespace as NS
from fastapi import BackgroundTasks, HTTPException
from app import cloud_media as media, database
from app.routers import n8n_callbacks as cb
from app.generation_models import GenerationJob
from app.generation_schemas import CompleteIn

class PublishTests(unittest.TestCase):
    def setUp(self):
        self.story=NS(id=1,user_id=2,status="generating")
        self.job=NS(id=3,user_id=2,story_id=1,status="running",result=None,current_stage="video")
        self.assets=[NS(user_id=2,story_id=1,kind=k,page_index=1,rel_path="file") for k in ("video","comic_page","scene_image")]
        self.db=MagicMock()
        self.db.get.side_effect=lambda cls,*a,**kw:self.job if cls is GenerationJob else self.story
        self.db.scalar.side_effect=lambda query: 1 if query.column_descriptions[0]["name"]=="story_id" else self.story
        self.db.scalars.return_value.all.side_effect=lambda:self.assets
        self.tasks=BackgroundTasks()
        for p in (patch.object(media,"bucket","test"),patch.object(media.gen_settings,"cloud_worker",True),
                  patch.object(cb,"job_to_out",lambda j:j),patch.object(database,"SessionLocal")):
            obj=p.start()
            self.addCleanup(p.stop)
            if obj is database.SessionLocal:
                obj.return_value.__enter__.return_value=self.db

    def complete(self):
        cb.post_complete(CompleteIn(page_count=1,scene_count=1),self.tasks,self.job,self.db)

    def test_wait_then_publish_once(self):
        self.complete()
        self.assertEqual((self.job.status,self.story.status,self.job.finished_at),("running","generating",None))
        self.complete()
        self.assertEqual(len(self.tasks.tasks),2)
        with self.assertRaises(HTTPException):
            cb._require_active(self.job)
        with patch.object(media,"promote",side_effect=[[],[MagicMock()]]) as push:
            media.transfer(3)
            self.assertEqual(self.story.status,"generating")
            media.transfer(3)
            media.transfer(3)
            self.assertEqual(push.call_count,2)
            self.assertEqual((self.job.status,self.story.status,self.job.result["r2_state"]),("completed","completed","uploaded"))

    def test_missing_media_never_published(self):
        self.complete()
        self.assets.pop()
        with patch.object(media,"promote") as push,patch.object(media,"cleanup") as cleanup:
            for _ in range(3):
                media.transfer(3)
            push.assert_not_called()
            cleanup.assert_called_with([])
            self.assertEqual((self.job.status,self.story.status,self.job.error_code),("failed","failed","cloud_upload_failed"))

    def test_local(self):
        with patch.object(media.gen_settings,"cloud_worker",False):
            self.complete()
            self.assertEqual(self.story.status,"completed")

    def test_dns(self):
        dialect=MagicMock()
        dialect.dbapi.OperationalError=OSError
        dialect.connect.side_effect=[OSError("could not translate host name"),"connected",OSError("bad password")]
        with patch.object(database.time,"sleep") as wait:
            self.assertEqual(database.connect_worker(dialect,None,[],{}),"connected")
            with self.assertRaises(OSError):
                database.connect_worker(dialect,None,[],{})
            wait.assert_called_once_with(1)


class SleepTests(unittest.TestCase):
    def test_resume_grace_expires_and_only_resets_on_pause(self):
        from datetime import datetime, timedelta, timezone
        import os
        with patch.dict(os.environ,LOCAL_DATABASE_URL="sqlite://"):
            from app.cloud_worker import recovery_until
        now=datetime.now(timezone.utc)
        grace=recovery_until(now,now-timedelta(hours=1),None)
        self.assertEqual(grace,now+timedelta(minutes=15))
        for i in range(1,81):
            later=now+timedelta(seconds=12*i)
            grace=recovery_until(later,later-timedelta(seconds=12),grace)
        self.assertLess(grace,later)
