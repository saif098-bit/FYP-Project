"""Story form options. Add new age groups here (and in frontend/src/config/storyOptions.ts)."""

AGE_GROUPS = [
    {"value": "5-7", "label": "5–7 years"},
    {"value": "7-11", "label": "7–11 years"},
]
AGE_GROUP_VALUES = {g["value"] for g in AGE_GROUPS}
AGE_LABELS = {g["value"]: g["label"] for g in AGE_GROUPS}

TITLE_MIN, TITLE_MAX = 3, 120
TOPIC_MIN, TOPIC_MAX = 3, 300
OBJECTIVE_MIN, OBJECTIVE_MAX = 3, 200
OBJECTIVES_MAX_COUNT = 5
NOTES_MAX = 1000

MAX_STORIES_PER_USER = 100
