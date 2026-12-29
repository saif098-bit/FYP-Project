import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { libraryApi } from '../api/library'
import { storiesApi } from '../api/stories'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { EmptyState } from '../components/EmptyState'
import { HistoryCard } from '../components/HistoryCard'
import { Icon } from '../components/Icon'
import { ListSkeleton } from '../components/ListSkeleton'
import { useToast } from '../context/ToastContext'
import { useErrorMessage } from '../hooks/useErrorMessage'
import { usePageMeta } from '../hooks/usePageMeta'
import type { HistoryItem } from '../types/library'
import { isInProgress } from '../utils/experience'

const PAGE_SIZE = 12

type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; items: HistoryItem[]; total: number }

export default function HistoryPage() {
  usePageMeta('History', 'Your previously generated stories.', true)
  const toast = useToast()
  const errorMessage = useErrorMessage()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [moreBusy, setMoreBusy] = useState(false)
  const [retryingId, setRetryingId] = useState<string | null>(null)
  const loaded = useRef(0) // how many items are on screen (read by the refresh timer)

  const load = useCallback(async () => {
    setState({ status: 'loading' })
    try {
      const data = await libraryApi.history(PAGE_SIZE, 0)
      loaded.current = data.items.length
      setState({ status: 'ready', items: data.items, total: data.total })
    } catch (err) {
      setState({ status: 'error', message: errorMessage(err) })
    }
  }, [errorMessage])

  useEffect(() => {
    void load()
  }, [load])

  // Quietly refresh only while something is being generated.
  const anyInProgress = state.status === 'ready' && state.items.some((i) => isInProgress(i.story.status))
  useEffect(() => {
    if (!anyInProgress) return
    const timer = window.setInterval(() => {
      libraryApi
        .history(Math.max(loaded.current, PAGE_SIZE), 0)
        .then((data) => {
          loaded.current = data.items.length
          setState({ status: 'ready', items: data.items, total: data.total })
        })
        .catch(() => undefined) // keep what is shown; the next tick tries again
    }, 5000)
    return () => window.clearInterval(timer)
  }, [anyInProgress])

  const loadMore = async () => {
    if (state.status !== 'ready') return
    setMoreBusy(true)
    try {
      const data = await libraryApi.history(PAGE_SIZE, state.items.length)
      const known = new Set(state.items.map((i) => i.story.id))
      const items = [...state.items, ...data.items.filter((i) => !known.has(i.story.id))]
      loaded.current = items.length
      setState({ status: 'ready', items, total: data.total })
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setMoreBusy(false)
    }
  }

  const retry = async (storyId: string) => {
    setRetryingId(storyId)
    try {
      await storiesApi.generate(storyId)
      toast.success('Story generation started.')
      const data = await libraryApi.history(Math.max(loaded.current, PAGE_SIZE), 0)
      loaded.current = data.items.length
      setState({ status: 'ready', items: data.items, total: data.total })
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setRetryingId(null)
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>History</h1>
          <p className="lead">Reopen a lesson, download its comic, or check a previous generation attempt.</p>
        </div>
      </header>

      {state.status === 'loading' && <ListSkeleton count={3} label="Loading your history" />}

      {state.status === 'error' && (
        <div>
          <Alert kind="error">{state.message}</Alert>
          <div className="retry"><Button variant="secondary" onClick={() => void load()}>Try again</Button></div>
        </div>
      )}

      {state.status === 'ready' && state.items.length === 0 && (
        <EmptyState
          icon="clock"
          title="No generated stories yet"
          text="Stories you generate will appear here, ready to watch whenever you like."
          action={<Link to="/stories" className="btn btn-primary">Go to My Stories</Link>}
        />
      )}

      {state.status === 'ready' && state.items.length > 0 && (
        <>
          <ul className="story-grid">
            {state.items.map((item, index) => (
              <HistoryCard key={item.story.id} item={item} eager={index < 3} onRetry={(id) => void retry(id)} retrying={retryingId === item.story.id} />
            ))}
          </ul>
          <p className="history-foot">
            Showing {state.items.length} of {state.total}
          </p>
          {state.items.length < state.total && (
            <div className="history-more">
              <Button variant="secondary" loading={moreBusy} onClick={() => void loadMore()}>Show more</Button>
            </div>
          )}
        </>
      )}

      <p className="back-row">
        <Link to="/dashboard" className="link"><Icon name="arrow-left" size={15} /> Back to dashboard</Link>
      </p>
    </div>
  )
}
