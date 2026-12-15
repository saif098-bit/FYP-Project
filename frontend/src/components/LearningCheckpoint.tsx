import { useState } from 'react'
import type { QuizActivity } from '../types/library'
import { request, ApiError } from '../api/client'
import { newAttemptId } from '../utils/attempt'

interface Props { storyId: string; activities: QuizActivity[]; phase: 'pre' | 'delayed' }

export function LearningCheckpoint({storyId, activities, phase}: Props) {
  const [learner, setLearner] = useState('')
  const [attempt] = useState(newAttemptId)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [done, setDone] = useState(false)
  const index = activities.findIndex(a => a.kind === 'choice' || (a.kind === 'branch' && a.mode === 'practice'))
  const question = activities[index]
  if (!question || (question.kind !== 'choice' && question.kind !== 'branch')) return null
  async function answer(selected: number) {
    setBusy(true)
    try {
      const result = await request<{correct:boolean;feedback:string}>('/stories/'+storyId+'/assessment-checkpoints',{
        method:'POST', body:{learner:learner.trim(),phase,index,prompt:question.prompt,selected,attempt},
      })
      setDone(true)
      setMessage(phase === 'pre' ? 'Prediction saved. Watch the story to see what happens.' :
        (result.correct ? 'You remembered. ' : 'Look again. ') + result.feedback)
    } catch (error) { setMessage(error instanceof ApiError ? error.message : 'Please try again.') }
    finally { setBusy(false) }
  }
  return <details className="exp-card cast-list">
    <summary>{phase === 'pre' ? 'Before you watch: make a prediction' : 'Returning learner: try a memory check'}</summary>
    <label>Learner nickname<input className="control" maxLength={60} disabled={done || busy}
      value={learner} onChange={e=>setLearner(e.target.value)}/></label>
    <fieldset disabled={done || busy || !learner.trim()} className="story-quiz-options">
      <legend>{question.prompt}</legend>
      {question.options.map((option,i)=><button className="btn btn-secondary" key={option}
        type="button" onClick={()=>answer(i)}>{option}</button>)}
    </fieldset>
    <p role="status">{busy ? 'Saving your answer…' : message}</p>
  </details>
}
