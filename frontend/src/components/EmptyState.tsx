import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

interface Props {
  icon?: IconName
  title: string
  text: string
  action?: ReactNode
}

export function EmptyState({ icon = 'book', title, text, action }: Props) {
  return (
    <div className="empty">
      <span className="empty-icon"><Icon name={icon} size={26} /></span>
      <h2>{title}</h2>
      <p>{text}</p>
      {action}
    </div>
  )
}
