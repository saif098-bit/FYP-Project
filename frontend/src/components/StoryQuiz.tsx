import { useState } from 'react'
import type { QuizActivity } from '../types/library'
import { request } from '../api/client'
import { Button } from './Button'

import { newAttemptId } from '../utils/attempt'
import { activitySequence, displayLearners, personalize, scenarioText, scenarioParagraph } from '../utils/quizActivities'
import '../styles/story-activities.css'

interface Props {
  storyId: string
  activities: QuizActivity[]
  sceneImage: (scene: number) => string | undefined
  onComplete: () => void
}

export function StoryQuiz({ storyId, activities, sceneImage, onComplete }: Props) {
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [solved, setSolved] = useState(0)
  const [firstChoice, setFirstChoice] = useState<number | null>(null)
  const [hintUsed, setHintUsed] = useState(false)
  const [reinforced, setReinforced] = useState(false)
  const [transfer, setTransfer] = useState({ independent: 0, assisted: 0 })
  const [learnerCount, setLearnerCount] = useState(1)
  const [names, setNames] = useState(['', '', ''])
  const [learners, setLearners] = useState<{ name: string; attempt: string }[]>([])
  const [nameError, setNameError] = useState('')
  const [saving,setSaving] = useState(false)
  const [saveError,setSaveError] = useState('')
  if (!learners.length) return (
    <section className="exp-card activity-setup" aria-labelledby="activity-setup-title">
      <h2 id="activity-setup-title">Who is doing the activities?</h2>
      <form onSubmit={event => {
        event.preventDefault()
        const selectedNames = names.slice(0, learnerCount).map(name => name.trim())
        if (selectedNames.some(name => !name)) {
          setNameError('Enter a name or nickname for each learner.')
          return
        }
        if (new Set(selectedNames.map(name => name.toLowerCase())).size !== selectedNames.length) {
          setNameError('Use a different nickname for each learner.')
          return
        }
        setNameError('')
        setLearners(selectedNames.map(name => ({ name, attempt: newAttemptId() })))
      }}>
        <fieldset className="activity-player-count">
          <legend>Number of learners</legend>
          {[1, 2, 3].map(count => (
            <label key={count}>
              <input type="radio" name="learner-count" checked={learnerCount === count}
                onChange={() => { setLearnerCount(count); setNameError('') }} />
              {count} {count === 1 ? 'learner' : 'learners'}
            </label>
          ))}
        </fieldset>
        <div className="activity-name-fields">
          {names.slice(0, learnerCount).map((name, position) => (
            <label key={position}>
              {learnerCount === 1 ? 'Name or nickname' : `Learner ${position + 1} name or nickname`}
              <input required className="control" maxLength={60} autoComplete="off" value={name}
                onChange={event => {
                  const value = event.target.value
                  setNameError('')
                  setNames(previous => previous.map((entry, i) => i === position ? value : entry))
                }} />
            </label>
          ))}
        </div>
        {nameError && <p role="alert">{nameError}</p>}
        <Button type="submit">Start activities</Button>
      </form>
    </section>
  )
  const sequence = activitySequence(activities)
  const choiceCount = sequence.filter(({ activity }) => activity.kind === 'choice' || activity.kind === 'branch').length
  const transferCount = sequence.filter(({ activity }) => activity.kind === 'branch' && activity.mode === 'transfer').length
  const entry = sequence[index]
  const activity = entry?.activity
  const learnerNames = learners.map(learner => learner.name)
  const display = (text: string) => activity?.kind === 'branch' && activity.mode === 'transfer'
    ? scenarioText(text, learnerNames) : personalize(text, learnerNames)
  if (!activity) {
    return (
      <section className="exp-card" aria-labelledby="exp-title">
        <h2 id="exp-title">Mission complete</h2>
        {transferCount > 0 && <p>Everyday situations: {transfer.independent} of {transferCount} answered independently. {transfer.assisted} solved with help or another try.</p>}
        {choiceCount > 0 && <p>You solved {solved} of {choiceCount} story challenges.</p>}
        <div className="exp-actions">
          <Button variant="secondary" onClick={() => { setLearners([]); setIndex(0); setSolved(0); setTransfer({ independent: 0, assisted: 0 }) }}>Replay mission</Button>
          <Button onClick={onComplete}>Remember the story</Button>
        </div>
      </section>
    )
  }

  const hasChoices = activity.kind === 'choice' || activity.kind === 'branch'
  const correct = hasChoices && selected === activity.answer_index
  const next = async () => {
    if (saving) return
    setSaving(true)
    setSaveError('')
    try {
      const results = await Promise.allSettled(learners.map(({ name, attempt }) =>
        request('/stories/' + storyId + '/activity-results', { method: 'POST', body: {
          learner: name, attempt, index: entry.sourceIndex, prompt: activity.prompt,
          first: firstChoice, last: selected, hint: hintUsed, revealed,
        } }),
      ))
      if (results.some(result => result.status === 'rejected')) throw new Error('Activity result could not be saved')
    } catch {
      setSaveError('Your result could not be saved. Press the activity button again to retry.')
      return
    } finally { setSaving(false) }

    if (correct) setSolved(solved + 1)
    if (correct && activity.kind === 'branch' && activity.mode === 'transfer') {
      const independent = firstChoice === activity.answer_index && !hintUsed
      setTransfer(previous => ({
        independent: previous.independent + Number(independent),
        assisted: previous.assisted + Number(!independent),
      }))
    }
    setSelected(null)
    setFirstChoice(null)
    setHintUsed(false)
    setReinforced(false)
    setRevealed(false)
    setIndex(index + 1)
  }

  const completed = hasChoices ? correct : revealed
  if (activity.kind === 'branch') {
    const illustration = activity.scene_number ? sceneImage(activity.scene_number) : undefined
    const consequence = selected === null ? '' : activity.consequences[selected]
    const feedback = consequence || (correct ? activity.feedback : 'That choice didn’t solve the problem. Try a different action.')
    return (
      <section className="exp-card mission-card" aria-labelledby="exp-title">
        <header className="mission-header">
          <div>
            <span className="eyebrow">{activity.mode === 'transfer' ? 'In everyday life' : 'Back to the story'}</span>
            <h2 id="exp-title">{activity.mode === 'transfer' ? 'What would you do?' : 'Think about the story'}</h2>
          </div>
          <span className="mission-progress">{index + 1} of {sequence.length}</span>
        </header>
        <div className="mission-scene">
          {illustration && (selected !== null || reinforced) && <img src={illustration} alt="Revisit the scene to look for evidence" />}
          {activity.mode === 'transfer' && activity.setup
            ? <div className="activity-scenario" aria-label={`Scenario for ${displayLearners(learnerNames)}`}>
                <p>{scenarioParagraph(activity.setup, learnerNames)}</p>
              </div>
            : activity.setup && <p>{activity.setup}</p>}
        </div>
        <fieldset className="story-quiz-options mission-choices">
          <legend>{display(activity.prompt)}</legend>
          {activity.options.map((option, i) => (
            <Button key={option} variant={selected === i ? 'primary' : 'secondary'}
              disabled={saving || selected !== null} onClick={() => { setFirstChoice(firstChoice ?? i); setSelected(i) }}>
              {display(option)}
            </Button>
          ))}
        </fieldset>
        <div className="mission-outcome" aria-live="polite">
          {selected !== null && <>
            <strong>{correct ? 'That helped!' : 'Try another choice'}</strong>
            <p>{display(feedback)}</p>
            {!correct && !hintUsed && <p>Use the clue if you need help deciding.</p>}
          </>}
          {(hintUsed || reinforced) && !correct && <p><strong>Clue</strong> {display(activity.hint)}</p>}
        </div>
        {saveError && <p role="alert">{saveError}</p>}
        <div className="exp-actions">
          {!correct && !hintUsed && <Button variant="ghost" onClick={() => setHintUsed(true)}>Get a clue</Button>}
          {selected !== null && !correct && (
            <Button variant="secondary" disabled={saving} onClick={() => { setReinforced(true); setHintUsed(true); setSelected(null) }}>Look again and try</Button>
          )}
          <Button variant={correct ? 'primary' : 'secondary'} loading={saving} onClick={next}>
            {correct ? 'Continue' : 'Skip this scene'}
          </Button>
        </div>
      </section>
    )
  }
  return (
    <section className="exp-card" aria-labelledby="exp-title">
      <h2 id="exp-title">Try the activities</h2>
      <p className="exp-hint">Activity {index + 1} of {sequence.length}</p>
      {activity.kind === 'choice' ? (
        <fieldset className="story-quiz-options">
          <legend>{display(activity.prompt)}</legend>
          {activity.options.map((option, i) => (
            <Button
              key={option}
              variant={selected === i ? 'primary' : 'secondary'}
              aria-pressed={selected === i}
              disabled={saving || correct || (revealed && selected === i)}
              onClick={() => { setFirstChoice(firstChoice ?? i); setSelected(i); setRevealed(true) }}
            >
              {display(option)}
            </Button>
          ))}
        </fieldset>
      ) : (
        <div className="exp-question"><p>{activity.prompt}</p></div>
      )}
      <div aria-live="polite" className="story-quiz-feedback">
        {revealed && (activity.kind !== 'choice' || correct ? (
          <p>{activity.feedback}</p>
        ) : <p>Try another choice. Think about what happened in the story.</p>)}
      </div>
      {saveError && <p role="alert">{saveError}</p>}
      <div className="exp-actions">
        {activity.kind !== 'choice' && !revealed && (
          <Button onClick={() => setRevealed(true)}>Show the story’s lesson</Button>
        )}
        <Button variant={completed ? 'primary' : 'secondary'} loading={saving} onClick={next}>
          {completed ? 'Continue' : 'Skip activity'}
        </Button>
      </div>
    </section>
  )
}
