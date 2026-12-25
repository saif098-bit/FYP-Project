import type { QuizActivity } from '../types/library'

export function activitySequence(activities: QuizActivity[]) {
  const entries = activities.map((activity, sourceIndex) => ({ activity, sourceIndex }))
  const everyday = entries.filter(({ activity }) => activity.kind === 'branch' && activity.mode === 'transfer')
  const story = entries.filter(({ activity }) => activity.kind !== 'branch' || activity.mode !== 'transfer')
  return [...story.slice(0, 2), ...everyday.slice(0, 3)]
}

export function displayLearners(names: string[]) {
  return new Intl.ListFormat('en', { style: 'long', type: 'conjunction' }).format(names)
}

export function personalize(text: string, names: string[]) {
  return text.replace(/\[(learner|learners)\]/gi, (_, role: string) =>
    role.toLowerCase() === 'learner' ? names[0] : displayLearners(names),
  )
}

export function scenarioLines(setup: string, names: string[]) {
  const hasNames = /\[learners?\]/i.test(setup)
  const sentences = setup.match(/[^.!?]+(?:[.!?]+|$)/g) ?? []
  const lines = sentences.map(sentence => sentence.trim()).filter(Boolean)
  return hasNames ? lines.map(line => personalize(line, names)) : [`Imagine this happens to ${displayLearners(names)}.`, ...lines]
}
