import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { request } from '../api/client'
import { Button } from '../components/Button'
import { ProgressCharts } from '../components/ProgressCharts'
import { usePageMeta } from '../hooks/usePageMeta'
import { checkpointPairs, displayPrompt, learnerProfiles, outcomeLabels } from '../utils/progress'
import type { Learner, Lesson, Progress, RecentStory } from '../utils/progress'
import './LearnerProgressPage.css'

const formatDate = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
const date = (value: string) => formatDate.format(new Date(value))
const quizLink = (story: RecentStory) => '/stories/' + story.story_id + '/learn?step=quiz'

function LessonRecord({ lesson }: { lesson: Lesson }) {
  const pairs = checkpointPairs(lesson.checks)
  const goal = lesson.results.find(row => row.objective)?.objective
  return <details className="lp-record">
    <summary><span><strong>{lesson.title}</strong><small>Last activity {date(lesson.last)}</small></span>
      <span className="lp-count">{lesson.results.length} {lesson.results.length === 1 ? 'activity' : 'activities'}</span>
    </summary>
    <div className="lp-record-body">
      {goal && <p className="lp-goal">{goal}</p>}
      {lesson.results.length > 0 && <ul className="lp-answers">{lesson.results.map(row =>
        <li key={row.prompt}><span>{displayPrompt(row.prompt)}</span>
          <strong className="lp-outcome" data-outcome={row.outcome}>{outcomeLabels[row.outcome] ?? 'Recorded'}</strong></li>)}</ul>}
      {pairs.length > 0 && <section className="lp-checks" aria-label="Saved learning checks">
        <h3>Prediction and recall</h3>
        {pairs.map(({ pre, delayed, matched }) => {
          const row = (pre ?? delayed)!
          return <div className="lp-check" key={JSON.stringify([row.generation_id, row.index, row.prompt])}>
            {!lesson.results.some(result => result.prompt === row.prompt) && <p>{displayPrompt(row.prompt)}</p>}
            {matched ? <dl>
              <div><dt>Before the story · {date(pre!.recorded_at)}</dt><dd>{pre!.correct ? 'Correct' : 'Incorrect'}</dd></div>
              <div><dt>Memory check · {date(delayed!.recorded_at)}</dt><dd>{delayed!.correct ? 'Correct' : 'Incorrect'}</dd></div>
            </dl> : <p className="lp-meta">{pre && delayed ? 'Both answers are saved. The memory check predates the prediction.' :
              pre ? 'Prediction saved. A matching memory check is needed for comparison.' :
                'Memory check saved. A matching prediction is needed for comparison.'}</p>}
          </div>
        })}
      </section>}
      <Link className="link" to={quizLink(lesson)}>Open story activities</Link>
    </div>
  </details>
}

function Profile({ learner }: { learner: Learner }) {
  const lessons = [...learner.lessons.values()]
  const results = lessons.flatMap(lesson => lesson.results)
  const independent = results.filter(row => row.outcome === 'independent').length
  return <div className="lp-content">
    <section className="lp-profile">
      <div className="lp-avatar" aria-hidden="true">{Array.from(learner.name)[0].toUpperCase()}</div>
      <div><h2>{learner.name}</h2><p>Last active {date(learner.last)}</p></div>
    </section>
    <dl className="lp-stats">
      <div><dt>Stories explored</dt><dd>{lessons.length}</dd></div>
      <div><dt>Activities recorded</dt><dd>{results.length}</dd></div>
      <div><dt>Answered independently</dt><dd>{independent}</dd></div>
    </dl>
    {results.length > 0 && <ProgressCharts results={results} />}
    <section className="lp-section" aria-label="Story history">
      <h2>Story history</h2><p className="lp-meta">Open a story to review answers and saved learning checks.</p>
      <div className="lp-records">{lessons.map(lesson => <LessonRecord key={lesson.story_id} lesson={lesson} />)}</div>
    </section>
  </div>
}

function Overview({ profiles, recent }: { profiles: Learner[]; recent: RecentStory[] }) {
  const counts = new Map<string, number>()
  for (const profile of profiles) {
    for (const id of profile.lessons.keys()) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return <div className="lp-content">
    <dl className="lp-stats">
      <div><dt>Learners with records</dt><dd>{profiles.length}</dd></div>
      <div><dt>Stories with learning records</dt><dd>{counts.size}</dd></div>
    </dl>
    <section className="lp-section" aria-labelledby="lp-recent">
      <h2 id="lp-recent">Recent stories</h2>
      <p className="lp-meta">A learner appears after their first answer or learning check is saved.</p>
      {recent.length ? <ul className="lp-recent">{recent.map(story => {
        const count = counts.get(story.story_id) ?? 0
        return <li key={story.story_id}>
          <div><strong>{story.title}</strong><span className="lp-meta">{count ? count + (count === 1 ? ' learner recorded' : ' learners recorded') : 'Awaiting first learner activity'}</span></div>
          <Link className="link" to={quizLink(story)}>Open activities<span className="lp-visually-hidden"> for {story.title}</span></Link>
        </li>
      })}</ul> : <p className="lp-meta">Completed stories will appear here. <Link className="link" to="/stories">Go to My Stories</Link></p>}
    </section>
  </div>
}

export default function LearnerProgressPage() {
  usePageMeta('Learner progress', 'Review saved activities and story history for each learner.', true)
  const [data, setData] = useState<Progress>()
  const [error, setError] = useState(false)
  const [reload, setReload] = useState(0)
  const [selected, setSelected] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    setError(false)
    request<Progress>('/learner-progress/details', { signal: controller.signal })
      .then(value => {
        if (!value || !Array.isArray(value.results) || !Array.isArray(value.checkpoints) || !Array.isArray(value.recent_stories)) {
          throw new Error('Unexpected progress response')
        }
        if (!controller.signal.aborted) setData(value)
      })
      .catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [reload])
  const profiles = useMemo(() => data ? learnerProfiles(data) : [], [data])
  const active = profiles.find(learner => learner.id === selected)
  return <div className="page lp-page">
    <header className="page-head"><div><h1>Learner progress</h1><p className="lead">
      Review each learner’s story history, activity outcomes and saved learning checks.</p></div></header>
    {error ? <div className="lp-section" role="alert"><p>Progress could not load.</p>
      <Button onClick={() => setReload(value => value + 1)}>Try again</Button></div> : !data ? <p role="status">Loading progress…</p> :
      <div className="lp-workspace">
        <nav className="lp-learners" aria-label="Learner profiles">
          <h2>Learners</h2>
          <button type="button" onClick={() => setSelected('')} aria-pressed={!active}>Overview</button>
          {profiles.map(learner => <button type="button" key={learner.id} onClick={() => setSelected(learner.id)}
            aria-pressed={active?.id === learner.id}>
            <span>{learner.name}</span><small>{learner.lessons.size}</small>
          </button>)}
        </nav>
        {active ? <Profile key={active.id} learner={active} /> : <Overview profiles={profiles} recent={data.recent_stories} />}
      </div>}
  </div>
}
