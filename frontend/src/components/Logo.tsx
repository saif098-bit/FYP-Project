import { Link } from 'react-router-dom'

interface Props {
  variant?: 'horizontal' | 'mark'
  height?: number
  to?: string
  tone?: 'primary' | 'reversed'
}

export function Logo({ variant = 'horizontal', height = 48, to = '/', tone = 'primary' }: Props) {
  const mark = variant === 'mark'
  const src = mark ? '/lernova.svg' : `/lernova-wordmark${tone === 'reversed' ? '-reversed' : ''}-v3.svg`
  return <Link to={to} className="logo-link lernova" aria-label="Lernova AI home"
    style={{ width: mark ? height : height * 880 / 240 }}>
    <img width={mark ? 240 : 880} height={240} src={src} alt="" />
  </Link>
}
