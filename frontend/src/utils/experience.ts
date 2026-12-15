/** Pure helpers for the guided story experience and History. No React, no network: unit-tested in tests/. */
import type { MediaRef, QuizActivity, StoryContent } from '../types/library'

export type Step = 'curious' | 'watch' | 'quiz' | 'remember'

export const STEPS: ReadonlyArray<{ id: Step; title: string }> = [
  { id: 'curious', title: 'Get Curious' },
  { id: 'watch', title: 'Watch the Story' },
  { id: 'remember', title: 'Remember the Story' },
]

const QUIZ_STEP = { id: 'quiz', title: 'Try the activities' } as const
export const storySteps = (withQuiz: boolean) => withQuiz ? [...STEPS.slice(0, 2), QUIZ_STEP, STEPS[2]] : STEPS

export function parseStep(value: string | null | undefined): Step | null {
  return storySteps(true).find((s) => s.id === value)?.id ?? null
}

export function stepIndex(step: Step): number {
  return STEPS.findIndex((s) => s.id === step)
}

export function neighbourStep(step: Step, delta: 1 | -1, withQuiz = false): Step {
  const steps = storySteps(withQuiz)
  const i = Math.min(Math.max(steps.findIndex((s) => s.id === step) + delta, 0), steps.length - 1)
  return steps[i].id
}

export function clampPage(index: number, count: number): number {
  if (count <= 0) return 0
  const i = Number.isFinite(index) ? Math.trunc(index) : 0
  return Math.min(Math.max(i, 0), count - 1)
}

/** Share of the recap seen so far, 1..100 (page 1 of 5 = 20). */
export function pageProgress(index: number, count: number): number {
  return count <= 0 ? 0 : Math.round(((clampPage(index, count) + 1) / count) * 100)
}

// ---------------------------------------------------------------- curiosity question
const MAX_QUESTION = 200
const normalise = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()

/** A question is shown before the video only if it is a real question that does not give the answer away. */
export function questionIsSafe(question: string, finalAnswer?: string): boolean {
  const q = question.trim()
  if (q.length < 8 || q.length > MAX_QUESTION || !q.endsWith('?')) return false
  if (/\bbecause\b/i.test(q)) return false // a reason inside the question is already an answer
  const answer = finalAnswer ? normalise(finalAnswer) : ''
  return !(answer.length >= 12 && normalise(q).includes(answer))
}

/**
 * Uses the question the workflow produced (planner field adventure_question). If there is none, or it is unsuitable,
 * falls back to a fixed, age-neutral prompt built only from the story title: nothing about the plot or the lesson.
 */
export function curiosityPrompt(title: string, content: StoryContent | null | undefined): { text: string; fromStory: boolean } {
  const q = content?.curiosity_question?.trim()
  if (q && questionIsSafe(q, content?.final_answer)) return { text: q, fromStory: true }
  const t = title.trim().slice(0, 80)
  return { text: `What do you think will happen in \u201C${t}\u201D? Look at the picture and think about it.`, fromStory: false }
}

/** Choose a saved scene with a lesson cue when its activity references the same image. */
export function selectSceneReplay(images: MediaRef[], activities: QuizActivity[]) {
  for (const activity of activities) {
    if (activity.kind !== 'branch' || activity.mode !== 'practice') continue
    const image = images.find(asset => asset.index === activity.scene_number)
    const cue = activity.hint.trim()
    if (image && cue) return { image, cue }
  }

  const image = images.reduce<MediaRef | undefined>(
    (first, asset) => !first || asset.index < first.index ? asset : first, undefined,
  )
  return image ? { image, cue: 'Look at what the characters are doing or holding. What does that tell you about this moment?' } : null
}

// ---------------------------------------------------------------- media addresses
/** Backend media paths start with /api. With a same-origin proxy they are used as they are; with an absolute API base the origin is added. */
export function resolveMediaUrl(path: string, apiBase: string): string {
  if (/^https?:\/\//i.test(path)) return path
  if (/^https?:\/\//i.test(apiBase)) {
    try {
      return new URL(apiBase).origin + path
    } catch {
      return path
    }
  }
  return path
}

/** Adds a throw-away query value so the browser asks again after a failed load. */
export function withRetry(url: string, attempt: number): string {
  return attempt <= 0 ? url : `${url}${url.includes('?') ? '&' : '?'}r=${attempt}`
}

export function storyFiles(storyId: string, apiBase: string) {
  const base = apiBase.replace(/\/+$/, '')
  const id = encodeURIComponent(storyId)
  return {
    video: `${base}/stories/${id}/media/video`,
    videoDownload: `${base}/stories/${id}/media/video?download=1`,
    pdf: `${base}/stories/${id}/comic.pdf`,
  }
}

export function filenameFromDisposition(header: string | null): string | null {
  if (!header) return null
  const clean = (n: string) => n.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 120) || null
  const star = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(header)
  if (star) {
    try {
      return clean(decodeURIComponent(star[1].trim().replace(/^"|"$/g, '')))
    } catch {
      /* fall through to the plain form */
    }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(header)
  return plain ? clean(plain[1].trim()) : null
}

// ---------------------------------------------------------------- status
export const isInProgress = (status: string) => status === 'queued' || status === 'generating'

export function statusChipClass(status: string): string {
  if (status === 'completed') return 'chip chip-ok'
  if (status === 'failed') return 'chip chip-fail'
  return 'chip chip-status'
}

// ---------------------------------------------------------------- remembered step (a convenience only; the story itself is on the server)
const stepKey = (storyId: string) => `storyspark:step:${storyId}`

export function loadStep(storyId: string, store: Pick<Storage, 'getItem'> | null): Step | null {
  try {
    return parseStep(store?.getItem(stepKey(storyId)))
  } catch {
    return null
  }
}

export function saveStep(storyId: string, step: Step, store: Pick<Storage, 'setItem'> | null): void {
  try {
    store?.setItem(stepKey(storyId), step)
  } catch {
    /* private mode or full storage: ignore */
  }
}

export function browserStore(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
