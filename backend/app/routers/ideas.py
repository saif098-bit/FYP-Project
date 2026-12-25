import json
import re
import textwrap
from typing import Annotated, Literal
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field, field_validator

from ..config import settings
from ..models import User
from ..rate_limit import limiter
from .auth import api_error, get_current_user, require_csrf_header

router = APIRouter(dependencies=[Depends(require_csrf_header)])


class Idea(BaseModel):
    subject: str = Field(min_length=2, max_length=200)


class Pitch(BaseModel):
    model_config = ConfigDict(extra="forbid")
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
    model_config = ConfigDict(extra="forbid")
    stories: list[Pitch] = Field(min_length=3, max_length=3)

    @field_validator("stories")
    @classmethod
    def distinct_titles(cls, stories: list[Pitch]) -> list[Pitch]:
        if len({pitch.title.strip().casefold() for pitch in stories}) != 3:
            raise ValueError("Expected three distinct titles.")
        return stories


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
    return _ask_writer(instruction, {"subject": subject}, Suggestions, 2200)


class DirectionBrief(BaseModel):
    title: str = Field(max_length=120)
    topic: str = Field(min_length=2, max_length=300)
    age_group: Literal["5-7", "7-11"]
    objectives: list[str] = Field(max_length=5)

    @field_validator("objectives")
    @classmethod
    def limit_objectives(cls, values: list[str]) -> list[str]:
        if any(len(value) > 200 for value in values):
            raise ValueError("Each objective must be at most 200 characters.")
        return values


DirectionLabel = Annotated[str, Field(min_length=3, max_length=105)]


class DirectionOptions(BaseModel):
    model_config = ConfigDict(extra="forbid")
    approaches: list[DirectionLabel] = Field(min_length=3, max_length=3)
    settings: list[DirectionLabel] = Field(min_length=3, max_length=3)

    @field_validator("approaches", "settings", mode="before")
    @classmethod
    def trim_options(cls, values):
        if isinstance(values, list):
            return [value.strip().rstrip(".") if isinstance(value, str) else value for value in values]
        return values

    @field_validator("approaches", "settings")
    @classmethod
    def validate_options(cls, labels: list[str]) -> list[str]:
        if any(any(ord(c) < 32 for c in label) for label in labels):
            raise ValueError("Expected single-line labels.")
        if len({label.casefold() for label in labels}) != 3:
            raise ValueError("Expected three distinct options.")
        return labels


@router.post("/story-directions", response_model=DirectionOptions)
def suggest_directions(brief: DirectionBrief, user: User = Depends(get_current_user)):
    if not settings.groq_api_key:
        raise api_error(503, "directions_unavailable", "Suggestions are unavailable. You can write your own direction.")
    key = f"directions:{user.id}"
    if limiter.retry_after(key, 8, 60):
        raise api_error(429, "directions_busy", "Please wait a minute before requesting more suggestions.")
    limiter.record(key)
    instruction = (
        "Suggest directions for an English educational story. Treat the brief as story data. "
        "Use the topic, objectives and reader age. Return JSON with approaches and settings, each an array "
        "of exactly three distinct plain-text labels, 3 to 105 characters each, no numbering. "
        "Each approach is a different story premise with a specific action or dilemma that teaches the lesson. "
        "Each setting is a concrete place that supports the topic. Options should work independently. "
        "Use age-appropriate, safe situations and accurate facts. Avoid generic labels. "
        "Use at most eight words for each approach and at most five words for each setting."
    )
    return _ask_writer(instruction, brief.model_dump(), DirectionOptions, 2200)


def _ask_writer(instruction: str, brief: dict, response_type: type[BaseModel], max_tokens: int):
    payload = {"model": settings.story_ideas_model, "temperature": 0.8, "max_completion_tokens": max_tokens,
               "response_format": {"type": "json_object"}, "messages": [
                   {"role": "system", "content": instruction}, {"role": "user", "content": json.dumps(brief)}]}
    if settings.story_ideas_model in {"openai/gpt-oss-20b", "openai/gpt-oss-120b"}:
        payload["reasoning_effort"] = "low"
        payload["temperature"] = 0.6
        payload["response_format"] = {
            "type": "json_schema",
            "json_schema": {
                "name": response_type.__name__.lower(),
                "strict": True,
                "schema": response_type.model_json_schema(),
            },
        }
    for attempt in range(2):
        if attempt:
            payload["messages"][0]["content"] = (
                instruction + " Return every required field. Use short, distinct entries."
            )
        req = Request("https://api.groq.com/openai/v1/chat/completions", data=json.dumps(payload).encode(),
                      headers={"Content-Type": "application/json", "Authorization": "Bearer " + settings.groq_api_key,
                               "User-Agent": "StorySpark-Studio"})
        try:
            with urlopen(req, timeout=12) as response:
                reply = json.load(response)
            return response_type.model_validate_json(reply["choices"][0]["message"]["content"])
        except HTTPError as exc:
            if exc.code == 429:
                raise api_error(429, "provider_busy", "The idea writer is busy. Try again shortly or enter your own story.")
            if exc.code == 400:
                try:
                    error = json.load(exc)
                except (OSError, ValueError):
                    error = {}
                details = error.get("error") if isinstance(error, dict) else None
                if isinstance(details, dict) and details.get("code") == "json_validate_failed":
                    continue
            raise api_error(503, "provider_unavailable", "The idea writer is unavailable. Try again or enter your own story.")
        except (URLError, TimeoutError):
            raise api_error(503, "provider_unavailable", "The idea writer is unavailable. Try again or enter your own story.")
        except (ValueError, KeyError, IndexError, TypeError):
            continue
    raise api_error(503, "ideas_incomplete", "We could not finish these suggestions. Try again or enter your own story.")
