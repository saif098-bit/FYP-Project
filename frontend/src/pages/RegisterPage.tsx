import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../api/auth'
import { ApiError } from '../api/client'
import { Alert } from '../components/Alert'
import { AuthShell } from '../components/AuthShell'
import { Button } from '../components/Button'
import { PasswordField } from '../components/PasswordField'
import { PasswordStrength } from '../components/PasswordStrength'
import { TextField } from '../components/TextField'
import { usePageMeta } from '../hooks/usePageMeta'
import { validateConfirm, validateEmail, validateName, validatePassword } from '../utils/validation'

export default function RegisterPage() {
  usePageMeta('Create your account', 'Create a StorySpark AI account to build illustrated learning stories for kids.')
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [serverFields, setServerFields] = useState<Record<string, string>>({})

  const errors = {
    name: submitted ? validateName(name) : null,
    email: submitted ? validateEmail(email) : null,
    password: submitted ? validatePassword(password) : null,
    confirm: submitted ? validateConfirm(password, confirm) : null,
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    setError(null)
    setServerFields({})
    if (validateName(name) || validateEmail(email) || validatePassword(password) || validateConfirm(password, confirm)) return

    setLoading(true)
    try {
      const res = await authApi.register({
        name: name.trim(),
        email: email.trim(),
        password,
        confirm_password: confirm,
      })
      navigate('/verify-email', { state: { email: res.email, cooldown: res.cooldown_seconds } })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) setServerFields(err.fields)
        else if (err.code === 'email_exists') setServerFields({ email: err.message })
        else setError(err.message)
      } else {
        setError('Something went wrong. Please try again.')
      }
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <h1>Create your account</h1>
      <p className="lead">Start turning lessons into stories children love.</p>

      {error && <Alert kind="error">{error}</Alert>}
      {serverFields.form && <Alert kind="error">{serverFields.form}</Alert>}

      <form onSubmit={onSubmit} noValidate>
        <TextField
          label="Full name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name ?? serverFields.name}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email ?? serverFields.email}
        />
        <PasswordField
          label="Password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password ?? serverFields.password}
        />
        <PasswordStrength password={password} />
        <PasswordField
          label="Confirm password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm ?? serverFields.confirm_password}
        />
        <Button type="submit" fullWidth loading={loading}>
          {loading ? 'Sending your code…' : 'Create account'}
        </Button>
      </form>

      <p className="switch">
        Already have an account? <Link to="/login" className="link">Sign in</Link>
      </p>
    </AuthShell>
  )
}
