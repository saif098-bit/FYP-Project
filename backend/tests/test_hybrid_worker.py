"""Verify worker availability and generation handoff without hosted services."""
import io
import json
import uuid
from types import SimpleNamespace
import unittest
from unittest.mock import MagicMock, patch

from fastapi import BackgroundTasks, HTTPException, Response
from app import worker_bridge
from app import generation_service
from app.routers import generation


class HeartbeatTests(unittest.TestCase):
    def test_fresh_stale_and_future_heartbeats(self):
        client = MagicMock()
        for age, expected in ((12, True), (76, False), (-20, False)):
            with self.subTest(age=age):
                client.get_object.return_value = {"Body": io.BytesIO(json.dumps({"at": 1000-age}).encode())}
                with patch.object(worker_bridge, "_storage", return_value=(client, "ci-only")), \
                     patch.object(worker_bridge.time, "time", return_value=1000):
                    self.assertIs(worker_bridge.ready(), expected)

    def test_offline_rejects_a_new_job(self):
        story = SimpleNamespace(id=uuid.uuid4(),status="draft")
        user = SimpleNamespace(id=uuid.uuid4())
        db = MagicMock()
        db.scalar.side_effect = [story, None]
        with patch("app.config.settings.cloud_library", True), patch.object(worker_bridge, "ready", return_value=False):
            with self.assertRaises(HTTPException) as raised:
                generation_service.request_generation(db,user,story.id)
        self.assertEqual(raised.exception.status_code,503)
        self.assertEqual(raised.exception.detail["code"],"generation_offline")
        db.add.assert_not_called()
        db.commit.assert_not_called()

    def test_cloud_request_notifies_worker_without_dispatching_local_job(self):
        story=SimpleNamespace(id=uuid.uuid4())
        user=SimpleNamespace(id=uuid.uuid4())
        tasks=BackgroundTasks()
        with patch("app.config.settings.cloud_library",True), patch.object(generation,"get_owned_story",return_value=story), \
             patch.object(generation,"request_generation",return_value=(object(),True)), \
             patch.object(generation,"job_to_out"), patch.object(generation,"GenerateOut"), \
             patch.object(worker_bridge,"notify") as notify:
            generation.start_generation(str(story.id),tasks,Response(),user,MagicMock())
        notify.assert_called_once_with()
        self.assertEqual(tasks.tasks,[])
