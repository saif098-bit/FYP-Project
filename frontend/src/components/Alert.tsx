import type { ReactNode } from 'react'
import { Icon } from './Icon'

export function Alert({ kind, children }: { kind: 'error' | 'success' | 'info'; children: ReactNode }) {
  return (
    <div className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <Icon name={kind === 'error' ? 'alert' : kind === 'info' ? 'info' : 'check'} size={18} />
      <div>{children}</div>
    </div>
  )
}
