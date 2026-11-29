export function ListSkeleton({ count = 3, label = 'Loading…' }: { count?: number; label?: string }) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <ul className="story-grid" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <li key={i} className="skeleton-card">
            <span className="skeleton sk-line sk-short" />
            <span className="skeleton sk-line" />
            <span className="skeleton sk-line sk-mid" />
          </li>
        ))}
      </ul>
    </div>
  )
}
