import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ApiError, request } from '../api/client'
import { libraryApi } from '../api/library'
import { storiesApi } from '../api/stories'
import { GenerationStage } from '../components/GenerationStage'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { ExperienceView } from '../components/ExperienceView'
import { Icon } from '../components/Icon'
import { ListSkeleton } from '../components/ListSkeleton'
import { useToast } from '../context/ToastContext'
import { useErrorMessage } from '../hooks/useErrorMessage'
import { usePageMeta } from '../hooks/usePageMeta'
import type { Experience } from '../types/library'
import type { Story } from '../types/story'
import { formatDate } from '../utils/format'
import { browserStore, loadStep, parseStep, saveStep, type Step } from '../utils/experience'

type State =
  | { status: 'loading' }
  | { status: 'ready'; data: Experience }
  | { status: 'pending'; story: Story; failure?: string } // exists, but there is nothing to show yet
  | { status: 'error'; message: string }

export default function StoryExperiencePage() {
  usePageMeta('Story', 'Get curious, watch the story and remember it.', true)
  const { storyId = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const errorMessage = useErrorMessage()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [starting, setStarting] = useState(false)

  const urlStep = parseStep(params.get('step'))
  const step: Step = urlStep ?? 'curious'

  const load = useCallback(async (background = false) => {
    if (!background) setState({ status: 'loading' })
    try {
      setState({ status: 'ready', data: await libraryApi.experience(storyId) })
    } catch (err) {
      if (err instanceof ApiError && err.status === 404 && err.code === 'not_generated') {
        try {
          const story = await storiesApi.get(storyId)
          const generation = story.status === 'failed'
            ? await request<{job: {error?: {message?: string}} | null}>(`/stories/${encodeURIComponent(storyId)}/generation`).catch(() => null)
            : null
          setState({ status: 'pending', story, failure: generation?.job?.error?.message })
        } catch (inner) {
          setState({ status: 'error', message: errorMessage(inner) })
        }
        return
      }
      setState({ status: 'error', message: errorMessage(err) })
    }
  }, [storyId, errorMessage])

  useEffect(() => {
    void load()
  }, [load])

  const generationActive = state.status === 'pending' &&
    (state.story.status === 'queued' || state.story.status === 'generating')
  useEffect(() => {
    if (!generationActive) return
    let active = true
    async function checkTerminalStatus() {
      try {
        const story = await storiesApi.get(storyId)
        if (active && (story.status === 'failed' || story.status === 'completed')) await load(true)
      } catch {
        // Keep the current progress visible during a transient poll failure.
      }
    }
    const timer = window.setInterval(() => void checkTerminalStatus(), 6000)
    return () => { active = false; window.clearInterval(timer) }
  }, [generationActive, storyId, load])

  // Opening a story without ?step= resumes at the step the child last reached on this device.
  const ready = state.status === 'ready'
  useEffect(() => {
    if (!ready || urlStep) return
    const saved = loadStep(storyId, browserStore())
    if (saved && saved !== 'curious') setParams({ step: saved }, { replace: true })
  }, [ready, urlStep, storyId, setParams])

  useEffect(() => {
    if (ready && urlStep) saveStep(storyId, urlStep, browserStore())
  }, [ready, urlStep, storyId])

  const changeStep = (s: Step) => {
    setParams({ step: s })
    window.scrollTo({ top: 0 })
  }

  const generate = async () => {
    setStarting(true)
    try {
      await storiesApi.generate(storyId)
      toast.success('Story generation started.')
      await load()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setStarting(false)
    }
  }

  const back = (
    <p className="back-row top">
      <Link to="/history" className="link"><Icon name="arrow-left" size={15} /> History</Link>
    </p>
  )

  if (state.status === 'loading') {
    return (
      <div className="page">
        {back}
        <ListSkeleton count={1} label="Loading your story" />
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="page page-narrow">
        {back}
        <Alert kind="error">{state.message}</Alert>
        <div className="retry"><Button variant="secondary" onClick={() => void load()}>Try again</Button></div>
      </div>
    )
  }

  if (state.status === 'pending') {
    const { story } = state
    const running = story.status === 'queued' || story.status === 'generating'
    return (
      <div className="page page-narrow">
        {back}
        <h1>{story.title}</h1>
        {running && <GenerationStage storyId={story.id} />}
        <div className="retry">
          {running && <Alert kind="info">This story is still being created. It can take several minutes. You can leave this page and come back from History.</Alert>}
          {story.status === 'failed' && <Alert kind="error">{state.failure || 'The last attempt stopped before all materials were ready.'}</Alert>}
          {story.status === 'draft' && <Alert kind="info">This story hasn't been generated yet.</Alert>}
          {story.status === 'completed' && <Alert kind="error">This story is marked as ready, but its files could not be found.</Alert>}
        </div>
        <div className="retry exp-actions">
          {running || story.status === 'completed' ? (
            <Button variant="secondary" onClick={() => void load()}>Check again</Button>
          ) : (
            <Button loading={starting} onClick={() => void generate()}>{story.status === 'failed' ? 'Try again' : 'Generate story'}</Button>
          )}
          <Button variant="ghost" onClick={() => navigate('/stories')}>Go to My Stories</Button>
        </div>
      </div>
    )
  }

  const { story } = state.data
  return (
    <div className="page">
      {back}
      {state.data.warnings.some(warning => warning.startsWith('Visual review:')) && (
        <Alert kind="info">Preview available. Some illustrations still need a visual check before sharing with learners.</Alert>
      )}
      <header className="page-head">
        <div>
          <div className="story-badges">
            <span className="chip chip-age">{story.age_group_label}</span>
            {state.data.completed_at && <span className="chip chip-ok">Ready {formatDate(state.data.completed_at)}</span>}
          </div>
          <h1 className="exp-title">{story.title}</h1>
          <p className="lead">{story.topic}</p>
        </div>
      </header>
      <ExperienceView data={state.data} step={step} onStep={changeStep} />
    </div>
  )
}
