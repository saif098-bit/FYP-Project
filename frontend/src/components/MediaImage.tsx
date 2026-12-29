import { useState } from 'react'
import { withRetry } from '../utils/experience'
import { Icon } from './Icon'

interface Props {
  src: string
  preview?: string | null
  alt: string
  className?: string
  loading?: 'lazy' | 'eager'
}

/** An authorized backend picture. If it cannot be loaded the user sees a clear message and a retry button, never a broken image. */
export function MediaImage({ src, preview, alt, className, loading = 'lazy' }: Props) {
  const [unavailable, setUnavailable] = useState<string>()
  const [attempt, setAttempt] = useState(0)
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <div className="media-error" role="alert">
        <Icon name="alert" size={22} />
        <p>This picture couldn't be loaded.</p>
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
  const direct = preview && preview !== unavailable ? preview : undefined
  return <img className={className} src={direct ?? withRetry(src, attempt)} alt={alt}
    loading={loading} decoding="async" referrerPolicy="no-referrer"
    onError={() => direct ? setUnavailable(direct) : setFailed(true)} />
}
