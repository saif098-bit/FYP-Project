import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../api/auth'
import { ApiError } from '../api/client'
import { Alert } from '../components/Alert'
import { AuthShell } from '../components/AuthShell'
import { Button } from '../components/Button'
import { OtpInput } from '../components/OtpInput'
import { PasswordField } from '../components/PasswordField'
import { PasswordStrength } from '../components/PasswordStrength'
import { TextField } from '../components/TextField'
import { useToast } from '../context/ToastContext'
import { useCooldown } from '../hooks/useCooldown'
import { usePageMeta } from '../hooks/usePageMeta'
import { validateConfirm, validateEmail, validatePassword } from '../utils/validation'

type Step = 'email' | 'code' | 'password' | 'done'

const fade = {
  initial: { opacity: 0, x: 16 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -16 },
  transition: { duration: 0.18 },
}

export default function ForgotPasswordPage() {
  usePageMeta('Reset your password', 'Recover access to your StorySpark AI account with a one-time code sent to your email.')
  const navigate = useNavigate()
  const toast = useToast()
  const { remaining, start } = useCooldown()

  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [otpKey, setOtpKey] = useState(0)
  const [resetToken, setResetToken] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const busy = useRef(false)

  const message = (err: unknown) => (err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')

  const sendCode = async (e?: FormEvent) => {
    e?.preventDefault()
    setSubmitted(true)
    setError(null)
    if (validateEmail(email)) return
    setLoading(true)
    try {
      const res = await authApi.forgotPassword(email.trim())
      start(res.cooldown_seconds)
      setCode('')
      setOtpKey((k) => k + 1)
      if (step === 'code') toast.success('If that email has an account, a new code is on its way.')
      setStep('code')
      setSubmitted(false)
    } catch (err) {
      if (err instanceof ApiError && err.retryAfter) start(err.retryAfter)
      setError(message(err))
    } finally {
      setLoading(false)
    }
  }

  const verifyCode = useCallback(
    async (value: string) => {
      if (busy.current) return
      busy.current = true
      setLoading(true)
      setError(null)
      try {
        const res = await authApi.verifyResetCode(email.trim().toLowerCase(), value)
        setResetToken(res.reset_token)
        setStep('password')
      } catch (err) {
        setError(message(err))
        setCode('')
        setOtpKey((k) => k + 1)
      } finally {
        setLoading(false)
        busy.current = false
      }
    },
    [email],
  )

  useEffect(() => {
    if (step === 'code' && code.length === 6) void verifyCode(code)
  }, [step, code, verifyCode])

  const savePassword = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    setError(null)
    if (validatePassword(password) || validateConfirm(password, confirm)) return
    setLoading(true)
    try {
      await authApi.resetPassword({ reset_token: resetToken, password, confirm_password: confirm })
      setStep('done')
      toast.success('Password updated.')
    } catch (err) {
      if (err instanceof ApiError && err.code === 'invalid_reset_token') {
        setStep('email')
        setSubmitted(false)
      }
      setError(message(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <AnimatePresence mode="wait" initial={false}>
        {step === 'email' && (
          <motion.div key="email" {...fade}>
            <h1>Forgot your password?</h1>
            <p className="lead">Enter your email and we'll send you a one-time code to reset it.</p>
            {error && <Alert kind="error">{error}</Alert>}
            <form onSubmit={sendCode} noValidate>
              <TextField
                label="Email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={submitted ? validateEmail(email) : null}
              />
              <Button type="submit" fullWidth loading={loading}>
                {loading ? 'Sending…' : 'Send reset code'}
              </Button>
            </form>
            <p className="switch">
              <Link to="/login" className="link">Back to sign in</Link>
            </p>
          </motion.div>
        )}

        {step === 'code' && (
          <motion.div key="code" {...fade}>
            <h1>Enter your code</h1>
            <p className="lead">
              If an account exists for <strong className="break">{email.trim()}</strong>, we've sent a 6-digit code. It expires in 10 minutes.
            </p>
            {error && <Alert kind="error">{error}</Alert>}
            <OtpInput key={otpKey} value={code} onChange={setCode} disabled={loading} invalid={!!error} />
            <p className="otp-status" aria-live="polite">{loading ? 'Verifying…' : ''}</p>
            <div className="otp-actions">
              <Button type="button" variant="secondary" fullWidth onClick={() => void sendCode()} disabled={remaining > 0 || loading}>
                {remaining > 0 ? `Resend code in ${remaining}s` : 'Resend code'}
              </Button>
            </div>
            <p className="switch">
              <button type="button" className="link link-btn" onClick={() => { setStep('email'); setError(null) }}>
                Use a different email
              </button>
            </p>
          </motion.div>
        )}

        {step === 'password' && (
          <motion.div key="password" {...fade}>
            <h1>Create a new password</h1>
            <p className="lead">Choose a strong password you haven't used elsewhere.</p>
            {error && <Alert kind="error">{error}</Alert>}
            <form onSubmit={savePassword} noValidate>
              <PasswordField
                label="New password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={submitted ? validatePassword(password) : null}
              />
              <PasswordStrength password={password} />
              <PasswordField
                label="Confirm new password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                error={submitted ? validateConfirm(password, confirm) : null}
              />
              <Button type="submit" fullWidth loading={loading}>
                {loading ? 'Updating…' : 'Update password'}
              </Button>
            </form>
          </motion.div>
        )}

        {step === 'done' && (
          <motion.div key="done" {...fade}>
            <h1>Password updated</h1>
            <Alert kind="success">Your password has been changed. Sign in with your new password.</Alert>
            <Button
              fullWidth
              onClick={() => navigate('/login', { state: { notice: 'Password updated. You can sign in now.' } })}
            >
              Continue to sign in
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthShell>
  )
}
