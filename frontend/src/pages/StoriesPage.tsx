import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { storiesApi } from '../api/stories'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EmptyState } from '../components/EmptyState'
import { Icon } from '../components/Icon'
import { ListSkeleton } from '../components/ListSkeleton'
import { StoryCard } from '../components/StoryCard'
import { useToast } from '../context/ToastContext'
import { useErrorMessage } from '../hooks/useErrorMessage'
import { usePageMeta } from '../hooks/usePageMeta'
import type { Story, StoryList } from '../types/story'

type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: StoryList }

export default function StoriesPage() {
  usePageMeta('My Stories', 'Your Lernova AI stories.', true)
  const toast = useToast()
  const errorMessage = useErrorMessage()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [pending, setPending] = useState<Story | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [startingId, setStartingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setState({ status: 'loading' })
    try {
      setState({ status: 'ready', data: await storiesApi.list(100) })
    } catch (err) {
      setState({ status: 'error', message: errorMessage(err) })
    }
  }, [errorMessage])

  useEffect(() => {
    void load()
  }, [load])

  // While any story is being generated, quietly refresh the list so its status stays current.
  const anyInProgress =
    state.status === 'ready' && state.data.items.some((s) => s.status === 'queued' || s.status === 'generating')
  useEffect(() => {
    if (!anyInProgress) return
    const timer = window.setInterval(() => {
      storiesApi
        .list(100)
        .then((data) => setState({ status: 'ready', data }))
        .catch(() => undefined) // keep showing the last known state; the next tick tries again
    }, 5000)
    return () => window.clearInterval(timer)
  }, [anyInProgress])

  const startGeneration = async (story: Story) => {
    setStartingId(story.id)
    try {
      const result = await storiesApi.generate(story.id)
      toast.success(result.already_active ? 'This story is already being created.' : 'Story generation started.')
      setState({ status: 'ready', data: await storiesApi.list(100) })
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setStartingId(null)
    }
  }

  const confirmDelete = async () => {
    if (!pending) return
    setDeleting(true)
    try {
      await storiesApi.remove(pending.id)
      const removedId = pending.id
      setState((s) =>
        s.status === 'ready'
          ? { status: 'ready', data: { items: s.data.items.filter((x) => x.id !== removedId), total: Math.max(0, s.data.total - 1) } }
          : s,
      )
      toast.success('Story deleted.')
      setPending(null)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setDeleting(false)
    }
  }

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const query = search.trim().toLowerCase()
  const visible = state.status === 'ready' ? state.data.items.filter(story =>
    (!statusFilter || story.status === statusFilter) &&
    [story.title, story.topic, ...story.learning_objectives].some(text => text.toLowerCase().includes(query))
  ) : []
  const total = state.status === 'ready' ? state.data.total : null

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>My Stories</h1>
          <p className="lead">
            {total === null ? 'Your stories.' : `${total} ${total === 1 ? 'story' : 'stories'}.`}
          </p>
        </div>
        <Link to="/stories/new" className="btn btn-primary">
          <Icon name="plus" size={18} /> Create New Story
        </Link>
      </header>

      {state.status === 'loading' && <ListSkeleton label="Loading your stories" />}

      {state.status === 'error' && (
        <div>
          <Alert kind="error">{state.message}</Alert>
          <div className="retry"><Button variant="secondary" onClick={() => void load()}>Try again</Button></div>
        </div>
      )}

      {state.status === 'ready' && state.data.items.length === 0 && (
        <EmptyState
          title="Your library is empty"
          text="Create a story draft with a title, topic, age group and learning objectives."
          action={
            <Link to="/stories/new" className="btn btn-primary">
              <Icon name="plus" size={18} /> Create Your First Story
            </Link>
          }
        />
      )}

      {state.status === 'ready' && state.data.items.length > 0 && (
        <><div className="shelf-tools"><label>Find a story<input type="search" value={search} placeholder="Title, topic or learning goal" onChange={e=>setSearch(e.target.value)} /></label>
          <label>Status<select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>
          {Object.entries({'':'All stories',draft:'Draft',queued:'Queued',generating:'Generating',completed:'Ready',failed:'Failed'}).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
        </div>
        <p role="status" className="shelf-count">{visible.length} {visible.length === 1 ? 'story' : 'stories'} found</p>
        {!visible.length && <Button variant="secondary" onClick={()=>{setSearch('');setStatusFilter('')}}>Clear filters</Button>}
        <ul className="story-grid">
          {visible.map((s, index) => (
            <StoryCard key={s.id} story={s} eager={index < 3} onDelete={setPending} onGenerate={(x) => void startGeneration(x)} generating={startingId === s.id} />
          ))}
        </ul></>
      )}

      <p className="back-row">
        <Link to="/dashboard" className="link"><Icon name="arrow-left" size={14} /> Back to dashboard</Link>
      </p>

      <ConfirmDialog
        open={pending !== null}
        title="Delete this story?"
        message={pending ? `“${pending.title}” will be permanently removed. This can't be undone.` : ''}
        confirmLabel="Delete story"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPending(null)}
      />
    </div>
  )
}
