import { Link } from 'react-router-dom'

interface Props {
  variant?: 'horizontal' | 'mark'
  height?: number
  to?: string
}

export function Logo({ variant = 'horizontal', height = 44, to = '/' }: Props) {
  return <Link to={to} className="logo-link spark-logo" aria-label="StorySpark AI home">
    <img src="/storyspark-mark.svg" width={height} height={height} alt="" />
    {variant === 'horizontal' && <span style={{fontSize:height * .63}}>Story<span>Spark</span> <small>AI</small></span>}
  </Link>
}
