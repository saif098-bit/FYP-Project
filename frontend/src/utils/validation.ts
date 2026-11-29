const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const validateName = (v: string): string | null => {
  const t = v.trim()
  if (!t) return 'Enter your name.'
  if (t.length < 2) return 'Name must be at least 2 characters.'
  if (t.length > 80) return 'Name is too long.'
  return null
}

export const validateEmail = (v: string): string | null => {
  const t = v.trim()
  if (!t) return 'Enter your email address.'
  if (!EMAIL_RE.test(t)) return 'Enter a valid email address.'
  return null
}

export const passwordChecks = (pw: string) => [
  { label: 'At least 8 characters', ok: pw.length >= 8 },
  { label: 'Upper and lowercase letters', ok: /[a-z]/.test(pw) && /[A-Z]/.test(pw) },
  { label: 'At least one number', ok: /\d/.test(pw) },
]

export const validatePassword = (pw: string): string | null => {
  if (!pw) return 'Create a password.'
  if (new TextEncoder().encode(pw).length > 72) return 'Password is too long.'
  const failed = passwordChecks(pw).find((c) => !c.ok)
  return failed ? `Password needs: ${failed.label.toLowerCase()}.` : null
}

export const validateConfirm = (pw: string, confirm: string): string | null => {
  if (!confirm) return 'Confirm your password.'
  if (pw !== confirm) return 'Passwords do not match.'
  return null
}
