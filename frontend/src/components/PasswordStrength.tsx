import { passwordChecks } from '../utils/validation'
import { Icon } from './Icon'

export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null
  return (
    <ul className="pw-rules" aria-label="Password requirements">
      {passwordChecks(password).map((c) => (
        <li key={c.label} className={c.ok ? 'ok' : ''}>
          <Icon name="check" size={14} />
          <span>
            {c.label}
            <span className="sr-only">{c.ok ? ' — met' : ' — not met yet'}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
