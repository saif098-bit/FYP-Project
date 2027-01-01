export type Result = {
  learner: string; story_id: string; title: string; objective: string | null;
  prompt: string; outcome: string; recorded_at: string
}
export type Checkpoint = Omit<Result, 'objective' | 'outcome'> & {
  phase: 'pre' | 'delayed'; generation_id: string; index: number; correct: boolean
}
export type RecentStory = { story_id: string; title: string }
export type Progress = { results: Result[]; checkpoints: Checkpoint[]; recent_stories: RecentStory[] }
export type Lesson = RecentStory & { results: Result[]; checks: Checkpoint[]; last: string }
export type Learner = { id: string; name: string; lessons: Map<string, Lesson>; last: string }

const nameKey = (name: string) => name.trim().normalize('NFC').replace(/\s+/g, ' ').toLowerCase()
const newestFirst = (a: { recorded_at: string }, b: { recorded_at: string }) =>
  Date.parse(b.recorded_at) - Date.parse(a.recorded_at)

export function displayPrompt(prompt: string) {
  return prompt.replace(/\[learners?\]/gi, 'the learners')
}

export function learnerProfiles({ results, checkpoints }: Progress): Learner[] {
  const profiles = new Map<string, Learner>()
  const seen = new Set<string>()
  const records = [
    ...results.map(row => ({ kind: 'result' as const, row })),
    ...checkpoints.map(row => ({ kind: 'checkpoint' as const, row })),
  ].sort((a, b) => newestFirst(a.row, b.row))
  for (const record of records) {
    const row = record.row
    const id = nameKey(row.learner)
    if (!id || !Number.isFinite(Date.parse(row.recorded_at))) continue
    if (!profiles.has(id)) profiles.set(id, { id, name: row.learner.trim(), last: row.recorded_at, lessons: new Map() })
    const profile = profiles.get(id)!
    if (!profile.lessons.has(row.story_id)) {
      profile.lessons.set(row.story_id, { story_id: row.story_id, title: row.title, last: row.recorded_at, results: [], checks: [] })
    }
    const lesson = profile.lessons.get(row.story_id)!
    if (record.kind === 'checkpoint') {
      lesson.checks.push(record.row)
    } else {
      const key = JSON.stringify([id, row.story_id, nameKey(row.prompt)])
      if (seen.has(key)) continue
      seen.add(key)
      lesson.results.push(record.row)
    }
  }
  return [...profiles.values()]
}

export function checkpointPairs(checkpoints: Checkpoint[]) {
  const groups = new Map<string, { pre?: Checkpoint; delayed?: Checkpoint }>()
  for (const row of [...checkpoints].sort(newestFirst)) {
    const key = JSON.stringify([row.generation_id, row.index, row.prompt])
    const pair = groups.get(key) ?? {}
    pair[row.phase] ??= row
    groups.set(key, pair)
  }
  return [...groups.values()].map(({ pre, delayed }) => ({
    pre, delayed,
    matched: !!pre && !!delayed && Date.parse(delayed.recorded_at) > Date.parse(pre.recorded_at),
  }))
}

export const outcomeLabels: Record<string, string> = {
  independent: 'Independent', 'with practice': 'With support', skipped: 'Skipped', reviewed: 'Reviewed',
}
