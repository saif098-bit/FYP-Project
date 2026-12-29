import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { libraryApi } from '../api/library'
import type { HistoryItem } from '../types/library'
import { storiesApi } from '../api/stories'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { EmptyState } from '../components/EmptyState'
import { Icon } from '../components/Icon'
import { ListSkeleton } from '../components/ListSkeleton'
import { StoryCard } from '../components/StoryCard'
import { useAuth } from '../context/AuthContext'
import { useErrorMessage } from '../hooks/useErrorMessage'
import { usePageMeta } from '../hooks/usePageMeta'
import type { StoryList } from '../types/story'
import garden from '../assets/forest-720.webp'

type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: StoryList }

export default function DashboardPage() {
  usePageMeta('Dashboard', 'Your Lernova AI workspace.', true)
  const { user } = useAuth()
  const errorMessage = useErrorMessage()
  const [materials, setMaterials] = useState<HistoryItem[]>([])
  const [state, setState] = useState<State>({ status: 'loading' })

  const load = useCallback(async () => {
    setState({ status: 'loading' })
    try {
      setState({ status: 'ready', data: await storiesApi.list(3) })
    } catch (err) {
      setState({ status: 'error', message: errorMessage(err) })
    }
  }, [errorMessage])

  useEffect(() => {
    void load()
    // Shortcuts and page counts can arrive after the visible cards.
    let active = true
    libraryApi.history(100, 0).then(history => {
      if (active) setMaterials(history.items)
    }).catch(() => { /* Shortcuts still open History if metadata is unavailable. */ })
    return () => { active = false }
  }, [load])

  const firstName = user?.name.trim().split(' ')[0] ?? ''

  const ready = materials.filter(item=>item.story.status==='completed')
  const video = ready.find(item=>item.has_video)
  const comic = ready.find(item=>item.page_count>0)
  return (
    <div className="page">
      <header className="workbench-hero">
        <div><p>Welcome back, {firstName}</p><h1>What story will you make today?</h1>
          <Link to="/stories/new" className="btn btn-primary"><Icon name="plus" size={18} /> Open story studio</Link>
        </div><img src={garden} alt="An explorer and a fox in a storybook forest" />
      </header>
      <nav aria-label="Workspace shortcuts" className="quick-shelf">
        <Link to="/stories/new"><Icon name="edit"/>Create a story</Link><Link to="/stories"><Icon name="layers"/>My stories</Link>
        <Link to={video ? '/stories/'+video.story.id+'/learn?step=watch' : '/history'}><Icon name="film"/>Learning videos</Link>
        <Link to={comic ? '/stories/'+comic.story.id+'/learn?step=remember' : '/history'}><Icon name="book"/>Comic stories</Link>
        <Link to="/progress"><Icon name="trend"/>Activity results</Link>
      </nav>
      <div className="dash-grid">
        <section aria-labelledby="recent-heading">
          <div className="section-head">
            <h2 id="recent-heading">Recent stories</h2>
            {state.status === 'ready' && state.data.total > 0 && (
              <Link to="/stories" className="link">View all ({state.data.total})</Link>
            )}
          </div>

          {state.status === 'loading' && <ListSkeleton count={2} label="Loading your stories" />}

          {state.status === 'error' && (
            <div>
              <Alert kind="error">{state.message}</Alert>
              <div className="retry"><Button variant="secondary" onClick={() => void load()}>Try again</Button></div>
            </div>
          )}

          {state.status === 'ready' && state.data.items.length === 0 && (
            <EmptyState
              title="No stories yet"
              text="Start with a topic you want to teach, then generate your first story."
              action={
                <Link to="/stories/new" className="btn btn-primary">
                  <Icon name="plus" size={18} /> Create Your First Story
                </Link>
              }
            />
          )}

          {state.status === 'ready' && state.data.items.length > 0 && (
            <ul className="story-grid single">
              {state.data.items.map((s) => (
                <StoryCard key={s.id} story={s} eager material={ready.find(item=>item.story.id===s.id)} />
              ))}
            </ul>
          )}
        </section>

        <aside className="panel studio-library"><Icon name="layers" size={28}/><h2>Your story library</h2>
          <p>Revisit finished videos, read the comics and play their learning activities.</p><Link className="link" to="/history">Explore library →</Link>
        </aside>
      </div>
    </div>
  )
}
