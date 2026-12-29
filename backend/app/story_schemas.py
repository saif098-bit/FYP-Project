import re
import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, computed_field, field_validator

from .story_options import (
    AGE_GROUP_VALUES,
    AGE_LABELS,
    NOTES_MAX,
    OBJECTIVE_MAX,
    OBJECTIVE_MIN,
    OBJECTIVES_MAX_COUNT,
    TITLE_MAX,
    TITLE_MIN,
    TOPIC_MAX,
    TOPIC_MIN,
)

_CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def _one_line(value: str) -> str:
    return " ".join(_CONTROL.sub("", value).split())


class StoryIn(BaseModel):
    """Body for create/update. Ownership is never read from the body (only from the session)."""

    title: str
    topic: str
    age_group: str
    learning_objectives: list[str]
    notes: str | None = None

    @field_validator("title")
    @classmethod
    def _title(cls, v: str) -> str:
        v = _one_line(v)
        if len(v) < TITLE_MIN:
            raise ValueError(f"Story title must be at least {TITLE_MIN} characters.")
        if len(v) > TITLE_MAX:
            raise ValueError(f"Story title must be at most {TITLE_MAX} characters.")
        return v

    @field_validator("topic")
    @classmethod
    def _topic(cls, v: str) -> str:
        v = _one_line(v)
        if len(v) < TOPIC_MIN:
            raise ValueError(f"Learning topic must be at least {TOPIC_MIN} characters.")
        if len(v) > TOPIC_MAX:
            raise ValueError(f"Learning topic must be at most {TOPIC_MAX} characters.")
        return v

    @field_validator("age_group")
    @classmethod
    def _age(cls, v: str) -> str:
        if v not in AGE_GROUP_VALUES:
            raise ValueError("Choose a valid age group.")
        return v

    @field_validator("learning_objectives")
    @classmethod
    def _objectives(cls, items: list[str]) -> list[str]:
        cleaned: list[str] = []
        seen: set[str] = set()
        for raw in items:
            text = _one_line(raw)
            if not text:
                continue
            if len(text) < OBJECTIVE_MIN:
                raise ValueError(f"Each learning objective must be at least {OBJECTIVE_MIN} characters.")
            if len(text) > OBJECTIVE_MAX:
                raise ValueError(f"Each learning objective must be at most {OBJECTIVE_MAX} characters.")
            key = text.lower()
            if key not in seen:
                seen.add(key)
                cleaned.append(text)
        if not cleaned:
            raise ValueError("Add at least one learning objective.")
        if len(cleaned) > OBJECTIVES_MAX_COUNT:
            raise ValueError(f"Use at most {OBJECTIVES_MAX_COUNT} learning objectives.")
        return cleaned

    @field_validator("notes")
    @classmethod
    def _notes(cls, v: str | None) -> str | None:
        if v is None:
            return None
        v = _CONTROL.sub("", v).strip()
        if not v:
            return None
        if len(v) > NOTES_MAX:
            raise ValueError(f"Story preferences must be at most {NOTES_MAX} characters.")
        return v


class StoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    topic: str
    age_group: str
    learning_objectives: list[str]
    notes: str | None
    status: str
    created_at: datetime
    updated_at: datetime

    @computed_field  # type: ignore[prop-decorator]
    @property
    def age_group_label(self) -> str:
        return AGE_LABELS.get(self.age_group, self.age_group)


class StoryListItem(StoryOut):
    cover_url: str | None = None
    cover_preview_url: str | None = None


class StoryListOut(BaseModel):
    items: list[StoryListItem]
    total: int
