import { useState } from 'react'
import type { QuizActivity } from '../types/library'
import { request } from '../api/client'
import { Button } from './Button'

// randomUUID is unavailable when opening the dev server over plain HTTP on Wi-Fi.
function newAttemptId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
}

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
  const [transfer, setTransfer] = useState<'first' | 'practice' | 'skipped' | null>(null)
  const [learner,setLearner] = useState('')
  const [started,setStarted] = useState(false)
  const [attempt,setAttempt] = useState(newAttemptId)
  const [saving,setSaving] = useState(false)
  const [saveError,setSaveError] = useState('')
  if (!started) return <section className="exp-card"><h2>Who is playing?</h2>
    <form onSubmit={e=>{e.preventDefault();if(learner.trim())setStarted(true)}}>
      <label>Learner name or nickname<input className="control" maxLength={60} required value={learner} onChange={e=>setLearner(e.target.value)}/></label>
      <Button type="submit">Start activities</Button>
    </form></section>
  const choiceCount = activities.filter((activity) => activity.kind === 'choice' || activity.kind === 'branch').length
  const activity = activities[index]
  if (!activity) {
    return (
      <section className="exp-card" aria-labelledby="exp-title">
        <h2 id="exp-title">Mission complete</h2>
        {transfer === 'first' && <p>You used the story’s lesson in a new situation on your first try.</p>}
        {transfer === 'practice' && <p>You worked through a new situation. You can replay it to see what happens with a different choice.</p>}
        {choiceCount > 0 && <p>You solved {solved} of {choiceCount} story challenges.</p>}
        <div className="exp-actions">
          <Button variant="secondary" onClick={() => { setStarted(false); setAttempt(newAttemptId()); setIndex(0); setSolved(0); setTransfer(null) }}>Replay mission</Button>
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
      await request('/stories/'+storyId+'/activity-results',{method:'POST',body:{
        learner:learner.trim(),attempt,index,prompt:activity.prompt,first:firstChoice,last:selected,hint:hintUsed,revealed
      }})
    } catch {
      setSaveError('Your result could not be saved. Press the activity button again to retry.')
      return
    } finally { setSaving(false) }

    if (correct) setSolved(solved + 1)
    if (activity.kind === 'branch' && activity.mode === 'transfer') {
      setTransfer(correct && firstChoice === activity.answer_index && !hintUsed ? 'first' :
        firstChoice !== null || hintUsed ? 'practice' : 'skipped')
    }
    setSelected(null)
    setFirstChoice(null)
    setHintUsed(false)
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
            <span className="eyebrow">{activity.mode === 'transfer' ? 'A new situation' : 'Step into the story'}</span>
            <h2 id="exp-title">Your story mission</h2>
          </div>
          <span className="mission-progress">{index + 1} of {activities.length}</span>
        </header>
        <div className="mission-scene">
          {illustration && <img src={illustration} alt="" />}
          {activity.setup && <p>{activity.setup}</p>}
        </div>
        <fieldset className="story-quiz-options mission-choices">
          <legend>{activity.prompt}</legend>
          {activity.options.map((option, i) => (
            <Button key={option} variant={selected === i ? 'primary' : 'secondary'}
              disabled={selected !== null} onClick={() => { setFirstChoice(firstChoice ?? i); setSelected(i) }}>
              {option}
            </Button>
          ))}
        </fieldset>
        <div className="mission-outcome" aria-live="polite">
          {selected !== null && <><strong>{correct ? 'That helped!' : 'What happened'}</strong><p>{feedback}</p></>}
          {hintUsed && !correct && <p><strong>Clue</strong> {activity.hint}</p>}
        </div>
        {saveError && <p role="alert">{saveError}</p>}
        <div className="exp-actions">
          {!correct && !hintUsed && <Button variant="ghost" onClick={() => setHintUsed(true)}>Get a clue</Button>}
          {selected !== null && !correct && (
            <Button variant="secondary" onClick={() => setSelected(null)}>Try another action</Button>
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
      <p className="exp-hint">Activity {index + 1} of {activities.length}</p>
      {activity.kind === 'choice' ? (
        <fieldset className="story-quiz-options">
          <legend>{activity.prompt}</legend>
          {activity.options.map((option, i) => (
            <Button
              key={option}
              variant={selected === i ? 'primary' : 'secondary'}
              aria-pressed={selected === i}
              disabled={correct || (revealed && selected === i)}
              onClick={() => { setFirstChoice(firstChoice ?? i); setSelected(i); setRevealed(true) }}
            >
              {option}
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
