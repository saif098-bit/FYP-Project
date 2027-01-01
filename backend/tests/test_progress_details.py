import unittest
from uuid import uuid4

from fastapi import Response
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.database import Base
from app.models import ActivityResult, AssessmentEvidence, Story
from app.routers.learning import progress, progress_details


class ProgressDetailsTests(unittest.TestCase):
    def test_owner_only_recent_stories_activity_and_evidence(self):
        from types import SimpleNamespace

        owner = SimpleNamespace(id=uuid4())
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        with Session(engine) as db:
            mine = Story(user_id=owner.id, title="The Bridge", topic="Bridges", age_group="5-7", status="completed")
            new = Story(user_id=owner.id, title="New Lesson", topic="Sharing", age_group="5-7", status="completed")
            other = Story(user_id=uuid4(), title="Private Story", topic="Science", age_group="7-11", status="completed")
            db.add_all([mine, new, other])
            db.flush()
            for story in (mine, other):
                db.add(ActivityResult(story_id=story.id, attempt=uuid4(), position=0,
                                      learner="Robin", prompt="What now?", outcome="independent"))
                db.add(AssessmentEvidence(story_id=story.id, attempt=uuid4(), position=0, phase="pre",
                    response={"learner":"Lee", "question":{"prompt":"What now?", "answer_index":1},
                              "correct":False, "generation_id":str(uuid4()), "recorded_at":"2026-12-30T12:00:00Z"}))
            db.add(AssessmentEvidence(story_id=mine.id, attempt=uuid4(), position=1, phase="pre",
                                      response={"learner":"Incomplete legacy record"}))
            db.commit()

            response = Response()
            result = progress_details(response, owner, db)
            self.assertEqual(result["results"], progress(owner, db))
            self.assertEqual([row["story_id"] for row in result["results"]], [mine.id])
            self.assertEqual({row["story_id"] for row in result["recent_stories"]}, {mine.id, new.id})
            self.assertEqual([row["learner"] for row in result["checkpoints"]], ["Lee"])
            self.assertNotIn("answer_index", result["checkpoints"][0])
            self.assertFalse(result["checkpoints"][0]["correct"])
            self.assertEqual(response.headers["cache-control"], "private, no-store")
