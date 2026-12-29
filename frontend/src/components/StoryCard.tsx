import { Link } from 'react-router-dom'
import { STATUS_LABELS } from '../config/storyOptions'
import type { Story } from '../types/story'
import { formatDate } from '../utils/format'
import type { HistoryItem } from '../types/library'
import { MediaImage } from './MediaImage'
import { API_BASE_URL } from '../config/env'
import { resolveMediaUrl } from '../utils/experience'
import { Icon } from './Icon'

interface Props {
  eager?: boolean
  material?: HistoryItem
  story: Story
  onDelete?: (story: Story) => void
  onGenerate?: (story: Story) => void
  generating?: boolean // a request to start generation is in flight for this card
}

export function StoryCard({ story, material, eager, onDelete, onGenerate, generating = false }: Props) {
  const cover = story.cover_url ?? material?.cover_url
  const n = story.learning_objectives.length
  const inProgress = story.status === 'queued' || story.status === 'generating'
  const canGenerate = onGenerate !== undefined && (story.status === 'draft' || story.status === 'failed')
  return (
    <li className="story-card">
      {cover && <MediaImage src={resolveMediaUrl(cover, API_BASE_URL)}
        preview={story.cover_preview_url ?? material?.cover_preview_url}
        loading={eager ? 'eager' : 'lazy'} alt="" className="recent-cover" />}
      <div className="story-badges">
        <span className="chip chip-age">{story.age_group_label}</span>
        <span className="chip chip-status">{STATUS_LABELS[story.status] ?? story.status}</span>
      </div>
      <h3>{story.title}</h3>
      {material && <p className="story-meta">{[material.has_video && 'Video',material.page_count>0 && material.page_count+' comic pages'].filter(Boolean).join(' · ')}</p>}
      <p className="story-topic">{story.topic}</p>
      <p className="story-meta">
        {n} learning objective{n === 1 ? '' : 's'} · Updated {formatDate(story.updated_at)}
      </p>
      {inProgress && <p className="story-meta">Your story is being created. This can take several minutes; you can leave this page.</p>}
      {story.status === 'failed' && <p className="story-meta">The last attempt stopped. <Link to={`/stories/${story.id}/learn`}>View failure details</Link></p>}
      <div className="story-actions">
        {story.status === 'completed' && (
          <Link to={`/stories/${story.id}/learn`} className="btn btn-primary btn-sm">
            <Icon name="play" size={15} /> Open story
          </Link>
        )}
        {inProgress && <Link className="btn btn-secondary btn-sm" to={`/stories/${story.id}/learn`}>View progress</Link>}
        {canGenerate && (
          <button type="button" className="btn btn-primary btn-sm" disabled={generating} onClick={() => onGenerate(story)}>
            {story.status === 'failed' ? 'Try again' : 'Generate story'}
          </button>
        )}
        {(story.status === 'draft' || story.status === 'failed') && (
          <Link to={`/stories/${story.id}/edit`} className="btn btn-secondary btn-sm">
            <Icon name="edit" size={15} /> {story.status === 'failed' ? 'Revise brief' : 'Edit'}
          </Link>
        )}
        {onDelete && story.status === 'draft' && (
          <button type="button" className="btn btn-danger btn-sm" onClick={() => onDelete(story)}>
            <Icon name="trash" size={15} /> Delete
          </button>
        )}
      </div>
    </li>
  )
}
