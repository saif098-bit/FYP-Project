import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { authApi } from '../api/auth'
import { ApiError } from '../api/client'
import { Alert } from '../components/Alert'
import { AuthShell } from '../components/AuthShell'
import { Button } from '../components/Button'
import { OtpInput } from '../components/OtpInput'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useCooldown } from '../hooks/useCooldown'
import { usePageMeta } from '../hooks/usePageMeta'

interface NavState {
  email?: string
  cooldown?: number
  notice?: string
}

const KEY = 'ss_pending_email'

export default function VerifyEmailPage() {
  usePageMeta('Verify your email', 'Enter the 6-digit code we emailed you to verify your StorySpark AI account.', true)
  const navigate = useNavigate()
  const state = (useLocation().state as NavState | null) ?? {}
  const { setUser } = useAuth()
  const toast = useToast()

  // Email is not a secret; keep it for page refreshes only for this tab.
  const email = state.email ?? sessionStorage.getItem(KEY) ?? ''
  useEffect(() => {
    if (state.email) sessionStorage.setItem(KEY, state.email)
  }, [state.email])

  const { remaining, start } = useCooldown()
  useEffect(() => {
    if (state.cooldown) start(state.cooldown)
  }, [state.cooldown, start])

  const [code, setCode] = useState('')
  const [otpKey, setOtpKey] = useState(0)
  const [verifying, setVerifying] = useState(false)
  const [resending, setResending] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const busy = useRef(false)

  const verify = useCallback(
    async (value: string) => {
      if (busy.current) return
      busy.current = true
      setVerifying(true)
      setError(null)
      try {
        const user = await authApi.verifyEmail(email, value)
        sessionStorage.removeItem(KEY)
        setSuccess(true)
        toast.success('Email verified. Welcome to StorySpark AI!')
        window.setTimeout(() => {
          setUser(user)
          navigate('/dashboard', { replace: true })
        }, 900)
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
        setCode('')
        setOtpKey((k) => k + 1) // remount inputs so focus returns to the first box
        setVerifying(false)
        busy.current = false
      }
    },
    [email, navigate, setUser, toast],
  )

  useEffect(() => {
    if (code.length === 6) void verify(code)
  }, [code, verify])

  const resend = async () => {
    setResending(true)
    setError(null)
    try {
      const res = await authApi.resendVerification(email)
      start(res.cooldown_seconds)
      setCode('')
      setOtpKey((k) => k + 1)
      toast.success('A new code is on its way.')
    } catch (err) {
      if (err instanceof ApiError && err.retryAfter) start(err.retryAfter)
      setError(err instanceof ApiError ? err.message : 'Could not resend the code.')
    } finally {
      setResending(false)
    }
  }

  if (!email) return <Navigate to="/register" replace />

  return (
    <AuthShell>
      <h1>Check your email</h1>
      <p className="lead">
        We sent a 6-digit code to <strong className="break">{email}</strong>. Enter it below. It expires in 10 minutes.
      </p>

      {state.notice && !error && <Alert kind="info">{state.notice}</Alert>}
      {success && <Alert kind="success">Verified! Taking you to your dashboard…</Alert>}
      {error && <Alert kind="error">{error}</Alert>}

      <OtpInput key={otpKey} value={code} onChange={setCode} disabled={verifying || success} invalid={!!error} />

      <p className="otp-status" aria-live="polite">
        {verifying && !success ? 'Verifying…' : ''}
      </p>

      <div className="otp-actions">
        <Button
          type="button"
          variant="secondary"
          fullWidth
          onClick={resend}
          loading={resending}
          disabled={remaining > 0 || verifying || success}
        >
          {remaining > 0 ? `Resend code in ${remaining}s` : 'Resend code'}
        </Button>
      </div>

      <p className="switch">
        Wrong email? <Link to="/register" className="link">Start over</Link>
      </p>
    </AuthShell>
  )
}
