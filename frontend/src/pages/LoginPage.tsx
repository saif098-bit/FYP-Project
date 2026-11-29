import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { authApi } from '../api/auth'
import { ApiError } from '../api/client'
import { Alert } from '../components/Alert'
import { AuthShell } from '../components/AuthShell'
import { Button } from '../components/Button'
import { PasswordField } from '../components/PasswordField'
import { TextField } from '../components/TextField'
import { useAuth } from '../context/AuthContext'
import { usePageMeta } from '../hooks/usePageMeta'
import { validateEmail } from '../utils/validation'

export default function LoginPage() {
  usePageMeta('Sign in', 'Sign in to your StorySpark AI workspace.')
  const navigate = useNavigate()
  const location = useLocation()
  const { setUser } = useAuth()
  const notice = (location.state as { notice?: string } | null)?.notice

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const emailError = submitted ? validateEmail(email) : null
  const passwordError = submitted && !password ? 'Enter your password.' : null

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    setError(null)
    if (validateEmail(email) || !password) return
    setLoading(true)
    try {
      const user = await authApi.login({ email: email.trim(), password, remember_me: remember })
      setUser(user)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.code === 'email_not_verified') {
        navigate('/verify-email', {
          state: { email: email.trim().toLowerCase(), cooldown: 60, notice: 'Please verify your email to finish signing in.' },
        })
        return
      }
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <h1>Welcome back</h1>
      <p className="lead">Sign in to continue to your StorySpark AI workspace.</p>

      {notice && <Alert kind="success">{notice}</Alert>}
      {error && <Alert kind="error">{error}</Alert>}

      <form onSubmit={onSubmit} noValidate>
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={emailError}
        />
        <PasswordField
          label="Password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={passwordError}
        />
        <div className="row-between">
          <label className="check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            <span>Keep me signed in for 30 days</span>
          </label>
          <Link to="/forgot-password" className="link">Forgot password?</Link>
        </div>
        <Button type="submit" fullWidth loading={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <p className="switch">
        New to StorySpark AI? <Link to="/register" className="link">Create an account</Link>
      </p>
    </AuthShell>
  )
}
