import { LIMITS } from '../config/storyOptions'
import type { StoryInput } from '../types/story'

export interface StoryFormValues {
  title: string
  topic: string
  ageGroup: string
  objectives: string[]
  notes: string
}

export interface StoryFormErrors {
  title?: string
  topic?: string
  ageGroup?: string
  objectives?: string
  objectiveItems?: Record<number, string>
  notes?: string
}

const clean = (s: string) => s.replace(/\s+/g, ' ').trim()

export function validateStory(v: StoryFormValues): StoryFormErrors {
  const e: StoryFormErrors = {}
  const title = clean(v.title)
  const topic = clean(v.topic)

  if (!title) e.title = 'Give your story a title.'
  else if (title.length < LIMITS.title.min) e.title = `Title must be at least ${LIMITS.title.min} characters.`
  else if (title.length > LIMITS.title.max) e.title = `Title must be at most ${LIMITS.title.max} characters.`

  if (!topic) e.topic = 'Describe what the story should teach.'
  else if (topic.length < LIMITS.topic.min) e.topic = `Topic must be at least ${LIMITS.topic.min} characters.`
  else if (topic.length > LIMITS.topic.max) e.topic = `Topic must be at most ${LIMITS.topic.max} characters.`

  if (!v.ageGroup) e.ageGroup = 'Choose an age group.'

  const filled = v.objectives.map(clean)
  if (!filled.some(Boolean)) {
    e.objectives = 'Add at least one learning objective.'
  } else {
    const items: Record<number, string> = {}
    filled.forEach((o, i) => {
      if (!o) return
      if (o.length < LIMITS.objective.min) items[i] = `At least ${LIMITS.objective.min} characters.`
      else if (o.length > LIMITS.objective.max) items[i] = `At most ${LIMITS.objective.max} characters.`
    })
    if (Object.keys(items).length) e.objectiveItems = items
  }

  if (v.notes.trim().length > LIMITS.notesMax) e.notes = `Keep this under ${LIMITS.notesMax} characters.`
  return e
}

export const hasErrors = (e: StoryFormErrors): boolean => Object.keys(e).length > 0

export function toStoryInput(v: StoryFormValues): StoryInput {
  return {
    title: clean(v.title),
    topic: clean(v.topic),
    age_group: v.ageGroup,
    learning_objectives: v.objectives.map(clean).filter(Boolean),
    notes: v.notes.trim() || null,
  }
}
