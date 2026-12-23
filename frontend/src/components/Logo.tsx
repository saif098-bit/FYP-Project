import { Link } from 'react-router-dom'

interface Props {
  variant?: 'horizontal' | 'mark'
  height?: number
  to?: string
}

export function Logo({ variant = 'horizontal', height = 48, to = '/' }: Props) {
  return <Link to={to} className="logo-link lernova" aria-label="Lernova AI home" style={{fontSize: height * .7}}>
    <img width={height} height={height} src="/lernova.svg" alt="" />
    {variant === 'horizontal' && <span>Lernova<small>AI</small></span>}
  </Link>
}
