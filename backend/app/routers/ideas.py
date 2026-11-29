import json
import re
import textwrap
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field, ValidationError, field_validator

from ..config import settings
from ..models import User
from ..rate_limit import limiter
from .auth import api_error, get_current_user, require_csrf_header

router = APIRouter(dependencies=[Depends(require_csrf_header)])


class Idea(BaseModel):
    subject: str = Field(min_length=2, max_length=200)


class Pitch(BaseModel):
    title: str = Field(min_length=3, max_length=100)
    premise: str = Field(min_length=10, max_length=300)
    goal: str = Field(min_length=5, max_length=200)


    @field_validator("premise", mode="before")
    @classmethod
    def fit_story_topic(cls, value):
        if isinstance(value, str) and len(value) > 300:
            sentences = re.split(r"(?<=[.!?])\s+", value.strip())
            brief = sentences[0]
            for sentence in sentences[1:]:
                if len(brief) + len(sentence) + 1 > 300:
                    break
                brief += " " + sentence
            return textwrap.shorten(brief, width=300, placeholder="…")
        return value


class Suggestions(BaseModel):
    stories: list[Pitch] = Field(min_length=3, max_length=3)


@router.post("/story-ideas", response_model=Suggestions)
def suggest(idea: Idea, user: User = Depends(get_current_user)):
    subject = idea.subject.strip()
    if len(subject) < 2:
        raise api_error(422, "short_subject", "Enter a subject or a lesson first.")
    if not settings.groq_api_key:
        raise api_error(503, "ideas_unavailable", "Story suggestions need a configured Groq key.")
    key = f"ideas:{user.id}"
    if limiter.retry_after(key, 12, 60):
        raise api_error(429, "ideas_busy", "Please wait a minute before requesting more ideas.")
    limiter.record(key)
    instruction = ("You design learning stories for children ages 5–11. Use the supplied subject as the lesson. "
                   "Interpret sayings by their meaning. Create three genuinely different, child-friendly story pitches "
                   "with different characters, settings and problems. In ONE sentence under 30 words, each premise names the protagonist, a concrete "
                   "dilemma or discovery, and what they do. Each goal states one observable learning outcome. "
                   "Write in English. Use accurate age-appropriate facts. Return JSON with a stories array of exactly "
                   "three objects, each with title (3–100 characters), premise (10–300), and goal (5–200).")
    payload = {"model": settings.story_ideas_model, "temperature": 0.8, "max_completion_tokens": 2200,
               "response_format": {"type": "json_object"}, "messages": [
                   {"role": "system", "content": instruction}, {"role": "user", "content": json.dumps({"subject": subject})}]}
    req = Request("https://api.groq.com/openai/v1/chat/completions", data=json.dumps(payload).encode(),
                  headers={"Content-Type": "application/json", "Authorization": "Bearer " + settings.groq_api_key,
                           "User-Agent": "StorySpark-Studio"})
    try:
        with urlopen(req, timeout=30) as response:
            reply = json.load(response)
        result = Suggestions.model_validate_json(reply["choices"][0]["message"]["content"])
        if len({p.title.strip().casefold() for p in result.stories}) != 3:
            raise ValueError("Repeated title")
        return result
    except HTTPError as exc:
        if exc.code == 429:
            raise api_error(429, "provider_busy", "The idea writer is busy. Try again shortly or enter your own story.")
        raise api_error(503, "provider_unavailable", "The idea writer is unavailable. Try again or enter your own story.")
    except (URLError, TimeoutError, ValueError, KeyError, IndexError, ValidationError):
        raise api_error(503, "ideas_incomplete", "We could not finish these suggestions. Try again or enter your own story.")
