import { Link } from 'react-router-dom'
import { AuthShell } from '../components/AuthShell'
import { usePageMeta } from '../hooks/usePageMeta'

export default function NotFoundPage() {
  usePageMeta('Page not found', 'The page you are looking for does not exist.', true)
  return (
    <AuthShell>
      <h1>Page not found</h1>
      <p className="lead">The page you're looking for doesn't exist or has moved.</p>
      <Link to="/" className="btn btn-primary btn-full">Go to home</Link>
    </AuthShell>
  )
}
