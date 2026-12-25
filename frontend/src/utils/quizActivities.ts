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

export function shortLearnerNames(names: string[]) {
  const parts = names.map(name => name.trim().split(/\s+/))
  const lengths = parts.map(() => 1)
  for (let round = 0; round < Math.max(0, ...parts.map(tokens => tokens.length)); round++) {
    const labels = parts.map((tokens, i) => tokens.slice(0, lengths[i]).join(' ').toLocaleLowerCase())
    const collisions = labels.map((label, i) => labels.some((other, j) => j !== i && other === label))
    if (!collisions.some(Boolean)) break
    collisions.forEach((collision, i) => {
      if (collision) lengths[i] = Math.min(lengths[i] + 1, parts[i].length)
    })
  }
  return parts.map((tokens, i) => tokens.slice(0, lengths[i]).join(' '))
}

export function personalize(text: string, names: string[]) {
  const shortNames = shortLearnerNames(names)
  return text.replace(/\[(learner|learners)\]/gi, (_, role: string) =>
    role.toLowerCase() === 'learner' ? (shortNames[0] || 'you') : (displayLearners(shortNames) || 'you'),
  )
}

export function scenarioParagraph(setup: string, names: string[]) {
  const text = setup.replace(/\s+/g, ' ').trim()
  if (!text) return ''
  if (!/\[learners?\]/i.test(text)) {
    return `Imagine this happens to ${displayLearners(shortLearnerNames(names)) || 'you'}. ${text}`
  }
  const marked = text.replace(/\[(learners?)\]/gi, (_, role: string) =>
    `[${role[0].toUpperCase()}${role.slice(1).toLowerCase()}]`,
  )
  const sentences = new Intl.Segmenter('en', { granularity: 'sentence' }).segment(marked)
  let previousRole = ''
  return Array.from(sentences, ({ segment }) => {
    const sentence = segment.trim()
    const subject = sentence.match(/^\[(learners?)\](?=\s)/i)
    const role = subject?.[1].toLowerCase() || ''
    const repeated = role && role === previousRole
    previousRole = role
    return repeated
      ? personalize(sentence.replace(/^\[learners?\]\s+/i, 'They ').replace(/^They was\b/i, 'They were'), names)
      : personalize(sentence, names)
  }).join(' ')
}
