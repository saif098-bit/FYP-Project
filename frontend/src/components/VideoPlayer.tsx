import { useEffect, useState } from 'react'
import { withRetry } from '../utils/experience'
import { Icon } from './Icon'

interface Props {
  src: string
  poster?: string
  preview?: string | null
  title: string
}

/** Plays the saved MP4 through the authenticated backend route (supports seeking). */
export function VideoPlayer({ src, poster, preview, title }: Props) {
  const [unavailable, setUnavailable] = useState<string>()
  useEffect(() => {
    if (!preview) return
    // Video elements do not expose a separate error event for an expired poster.
    const image = new Image()
    image.referrerPolicy = 'no-referrer'
    image.onerror = () => setUnavailable(preview)
    image.src = preview
    return () => { image.onerror = null }
  }, [preview])
  const [attempt, setAttempt] = useState(0)
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <div className="media-error" role="alert">
        <Icon name="alert" size={22} />
        <p>The video couldn't be played. It may be unavailable or your connection was interrupted.</p>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            setFailed(false)
            setAttempt((a) => a + 1)
          }}
        >
          Try again
        </button>
      </div>
    )
  }
  return (
    <div className="video-frame">
      <video
        className="video-el"
        controls
        preload="metadata"
        playsInline
        poster={preview && preview !== unavailable ? preview : poster}
        src={withRetry(src, attempt)}
        aria-label={`Video: ${title}`}
        onError={() => setFailed(true)}
      />
    </div>
  )
}
