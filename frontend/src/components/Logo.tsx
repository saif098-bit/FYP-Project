import { Link } from 'react-router-dom'

interface Props {
  variant?: 'horizontal' | 'mark'
  height?: number
  to?: string
}

export function Logo({ variant = 'horizontal', height = 48, to = '/' }: Props) {
  return <Link to={to} className="logo-link spark-logo" aria-label="Lernova AI home">
    <img src={variant === 'horizontal' ? '/learnova-logo.svg' : '/learnova-mark.svg'}
      width={variant === 'horizontal' ? Math.round(height * 3.81) : height} height={height} alt="" />
  </Link>
}
