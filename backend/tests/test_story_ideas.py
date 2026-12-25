import io
import json
import unittest
from unittest.mock import patch
from urllib.error import HTTPError

from fastapi import HTTPException

from app.routers import ideas


class StoryIdeasTests(unittest.TestCase):
    def test_retries_provider_schema_error_with_a_complete_request(self):
        failure = HTTPError("https://api.groq.com", 400, "Bad Request", None, io.BytesIO(
            b'{"error":{"code":"json_validate_failed"}}'
        ))
        options = {"approaches": ["Look closely", "Compare plants", "Ask for help"],
                   "settings": ["School garden", "Bright window", "Greenhouse"]}
        response = io.BytesIO(json.dumps({"choices": [
            {"message": {"content": json.dumps(options)}}
        ]}).encode())
        with patch.object(ideas.settings, "story_ideas_model", "openai/gpt-oss-20b"), \
             patch.object(ideas, "urlopen", side_effect=[failure, response]) as transport:
            result = ideas._ask_writer("Make plot directions.", {"title": "Garden"}, ideas.DirectionOptions, 2200)

        self.assertEqual(result.model_dump(), options)
        first, second = [json.loads(call.args[0].data) for call in transport.call_args_list]
        self.assertTrue(first["response_format"]["json_schema"]["strict"])
        self.assertEqual(first["messages"][1], second["messages"][1])
        self.assertIn("every required field", second["messages"][0]["content"])

    def test_rate_limit_does_not_trigger_an_extra_provider_call(self):
        limit = HTTPError("https://api.groq.com", 429, "Too Many Requests", None, None)
        with patch.object(ideas, "urlopen", side_effect=limit) as transport:
            with self.assertRaises(HTTPException) as error:
                ideas._ask_writer("Make story ideas.", {"subject": "Plants"}, ideas.Suggestions, 2200)

        self.assertEqual(error.exception.status_code, 429)
        transport.assert_called_once()
