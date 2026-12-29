import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { authApi, type AdminLoginChallenge } from '../api/auth'
import { ApiError } from '../api/client'
import { Alert } from '../components/Alert'
import { AuthShell } from '../components/AuthShell'
import { Button } from '../components/Button'
import { PasswordField } from '../components/PasswordField'
import { TextField } from '../components/TextField'
import { useAuth } from '../context/AuthContext'
import { useCooldown } from '../hooks/useCooldown'
import { usePageMeta } from '../hooks/usePageMeta'
import { validateEmail } from '../utils/validation'

export default function LoginPage({ admin = false }: { admin?: boolean }) {
  usePageMeta(admin ? 'Administrator sign in' : 'Sign in', 'Sign in to your Lernova AI workspace.')
  const navigate = useNavigate()
  const location = useLocation()
  const { setUser } = useAuth()
  const notice = (location.state as { notice?: string } | null)?.notice

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(!admin)
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [challenge, setChallenge] = useState<AdminLoginChallenge>()
  const [code, setCode] = useState('')
  const [resending, setResending] = useState(false)
  const [codeNotice, setCodeNotice] = useState('')
  const { remaining, start } = useCooldown()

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
      if ('requires_admin_code' in user) {
        setChallenge(user)
        setPassword('')
        setCode('')
        start(user.cooldown_seconds)
        setLoading(false)
        return
      }
      setUser(user)
      navigate(admin || user.role === 'admin' ? '/admin' : '/dashboard', { replace: true })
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

  const verifyCode = async (event: FormEvent) => {
    event.preventDefault()
    if (code.length !== 6) return
    setError(null)
    setCodeNotice('')
    setLoading(true)
    try {
      const user = await authApi.verifyAdminLogin(code)
      setUser(user)
      navigate('/admin', { replace: true })
    } catch (err) {
      handleChallengeError(err, 'Could not verify the code.')
    } finally {
      setLoading(false)
    }
  }

  function handleChallengeError(err: unknown, fallback: string) {
    setError(err instanceof ApiError ? err.message : fallback)
    if (err instanceof ApiError && err.code === 'admin_challenge_expired') {
      setCode('')
      setChallenge(undefined)
    }
    if (err instanceof ApiError && err.retryAfter) start(err.retryAfter)
  }

  const resendCode = async () => {
    setResending(true)
    setError(null)
    setCodeNotice('')
    try {
      const next = await authApi.resendAdminLogin()
      setChallenge(next)
      setCode('')
      start(next.cooldown_seconds)
      setCodeNotice('A new code was sent to your email.')
    } catch (err) {
      handleChallengeError(err, 'Could not resend the code.')
    } finally {
      setResending(false)
    }
  }

  if (challenge) return (
    <AuthShell>
      <h1>Verify administrator sign-in</h1>
      <p className="lead">Enter the six-digit code sent to <strong className="break">{challenge.email}</strong>.
        It expires in {Math.ceil(challenge.expires_in_seconds / 60)} minutes.</p>
      {codeNotice && <Alert kind="success">{codeNotice}</Alert>}
      {error && <Alert kind="error">{error}</Alert>}
      <form onSubmit={verifyCode}>
        <TextField label="Email verification code" inputMode="numeric" autoComplete="one-time-code" autoFocus
          spellCheck={false} value={code} onChange={event => setCode(event.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
          disabled={loading || resending} />
        <Button type="submit" fullWidth loading={loading} disabled={code.length !== 6 || resending}>Verify and sign in</Button>
        <Button type="button" variant="secondary" fullWidth loading={resending} disabled={remaining > 0 || loading} onClick={resendCode}>
          {remaining > 0 ? `Resend code in ${remaining}s` : 'Resend code'}
        </Button>
        <Button type="button" variant="secondary" fullWidth disabled={loading || resending}
          onClick={() => { setChallenge(undefined); setCode(''); setCodeNotice(''); setError(null) }}>Back to sign in</Button>
      </form>
    </AuthShell>
  )

  return (
    <AuthShell>
      <h1>{admin ? 'Administrator sign in' : 'Welcome back'}</h1>
      <p className="lead">{admin ? 'Use your authorized Lernova AI account to open the administration workspace.' : 'Sign in to continue to your Lernova AI workspace.'}</p>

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
          {!admin && <label className="check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            <span>Keep me signed in for 30 days</span>
          </label>}
          <Link to="/forgot-password" className="link">Forgot password?</Link>
        </div>
        <Button type="submit" fullWidth loading={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      {!admin && <p className="switch">
        New to Lernova AI? <Link to="/register" className="link">Create an account</Link>
      </p>}
    </AuthShell>
  )
}
