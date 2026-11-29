// Keep in sync with backend/app/story_options.py (the backend validates these too).
export const AGE_GROUPS: { value: string; label: string }[] = [
  { value: '5-7', label: '5–7 years' },
  { value: '7-11', label: '7–11 years' },
]

export const LIMITS = {
  title: { min: 3, max: 120 },
  topic: { min: 3, max: 300 },
  objective: { min: 3, max: 200 },
  objectivesMax: 5,
  notesMax: 1000,
}

export const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  queued: 'Waiting to start',
  generating: 'Generating…',
  completed: 'Ready',
  failed: 'Failed',
}
