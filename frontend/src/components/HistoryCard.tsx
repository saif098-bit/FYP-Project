import { useState } from 'react'
import { Link } from 'react-router-dom'
import { API_BASE_URL } from '../config/env'
import { STATUS_LABELS } from '../config/storyOptions'
import type { HistoryItem } from '../types/library'
import { formatDate } from '../utils/format'
import { isInProgress, resolveMediaUrl, statusChipClass, storyFiles } from '../utils/experience'
import { Button } from './Button'
import { DownloadButton } from './DownloadButton'
import { Icon } from './Icon'

function Thumb({ item, eager }: { item: HistoryItem; eager: boolean }) {
  const [rejected, setRejected] = useState<string>()
  const src = item.cover_url
  const direct = item.cover_preview_url !== rejected ? item.cover_preview_url : null
  const [failed, setFailed] = useState(false)
  return (
    <div className="history-thumb">
      {src && !failed ? (
        <img src={direct || resolveMediaUrl(src, API_BASE_URL)} alt="" referrerPolicy="no-referrer"
          loading={eager ? 'eager' : 'lazy'} decoding="async"
          onError={() => direct ? setRejected(direct) : setFailed(true)} />
      ) : (
        <Icon name="image" size={28} />
      )}
    </div>
  )
}

interface Props {
  item: HistoryItem
  eager?: boolean
  onRetry: (storyId: string) => void
  retrying: boolean
}

export function HistoryCard({ item, eager = false, onRetry, retrying }: Props) {
  const { story } = item
  const files = storyFiles(story.id, API_BASE_URL)
  const done = story.status === 'completed'
  const date = done && item.completed_at ? item.completed_at : story.created_at

  return (
    <li className="story-card history-card">
      {done && <Thumb item={item} eager={eager} />}
      <div className="story-badges history-badges">
        <span className="chip chip-age">{story.age_group_label}</span>
        <span className={statusChipClass(story.status)}>{STATUS_LABELS[story.status] ?? story.status}</span>
      </div>
      <h3>{story.title}</h3>
      <p className="story-topic">{story.topic}</p>
      <p className="story-meta">
        {done ? 'Ready' : 'Started'} {formatDate(date)}
        {done && item.page_count > 0 ? ` · ${item.page_count} comic page${item.page_count === 1 ? '' : 's'}` : ''}
      </p>
      {isInProgress(story.status) && <p className="story-meta">Your story is being created. This can take several minutes; you can leave this page.</p>}
      {story.status === 'failed' && <p className="story-meta">This attempt didn't finish. You can try again.</p>}
      <div className="story-actions history-actions">
        {done && (
          <>
            <Link to={`/stories/${story.id}/learn`} className="btn btn-primary btn-sm">
              <Icon name="play" size={15} /> Open story
            </Link>
            {item.has_video && <DownloadButton kind="video" url={files.videoDownload} label="Video" small />}
            {item.page_count > 0 && <DownloadButton kind="pdf" url={files.pdf} label="PDF" small />}
          </>
        )}
        {story.status === 'failed' && (
          <Button className="btn-sm" loading={retrying} onClick={() => onRetry(story.id)}>Try again</Button>
        )}
      </div>
    </li>
  )
}
