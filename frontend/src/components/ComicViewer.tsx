import { useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import { API_BASE_URL } from '../config/env'
import type { MediaRef } from '../types/library'
import { clampPage, pageProgress, resolveMediaUrl } from '../utils/experience'
import { Button } from './Button'
import { Icon } from './Icon'
import { MediaImage } from './MediaImage'

/** One story page at a time with Previous/Next and clear progress. `pages` must already contain only real story pages. */
export function ComicViewer({ pages, title }: { pages: MediaRef[]; title: string }) {
  const ordered = useMemo(() => [...pages].sort((a, b) => a.index - b.index), [pages])
  const count = ordered.length
  const [current, setCurrent] = useState(0)
  const i = clampPage(current, count)
  const page = ordered[i]

  // fetch the next picture early so turning the page feels instant
  const nextUrl = ordered[i + 1]?.url
  useEffect(() => {
    if (nextUrl) new Image().src = resolveMediaUrl(nextUrl, API_BASE_URL)
  }, [nextUrl])

  if (!page) return null
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') setCurrent(clampPage(i + 1, count))
    if (e.key === 'ArrowLeft') setCurrent(clampPage(i - 1, count))
  }

  return (
    <div className="comic" onKeyDown={onKey}>
      <div className="comic-stage" tabIndex={0} aria-label="Comic page. Use the left and right arrow keys to turn pages.">
        <MediaImage
          key={page.url}
          src={resolveMediaUrl(page.url, API_BASE_URL)}
          alt={`${title}, comic page ${i + 1} of ${count}`}
          className="comic-img"
          loading="eager"
        />
      </div>
      <div
        className="comic-progress"
        role="progressbar"
        aria-label="Reading progress"
        aria-valuemin={1}
        aria-valuemax={count}
        aria-valuenow={i + 1}
        aria-valuetext={`Page ${i + 1} of ${count}`}
      >
        <span style={{ width: `${pageProgress(i, count)}%` }} />
      </div>
      <p className="comic-count" aria-live="polite">Page {i + 1} of {count}</p>
      <div className="comic-nav">
        <Button variant="secondary" disabled={i === 0} onClick={() => setCurrent(clampPage(i - 1, count))}>
          <Icon name="arrow-left" size={16} /> Previous
        </Button>
        <Button variant="primary" disabled={i === count - 1} onClick={() => setCurrent(clampPage(i + 1, count))}>
          Next <Icon name="arrow-right" size={16} />
        </Button>
      </div>
    </div>
  )
}
