export function ProjectCredit({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  return (
    <p className={`project-credit credit-${tone}`}>
      <span>FYP — StorySpark AI</span>
      <span aria-hidden="true"> · </span>
      <span>Saifullah (AI / Backend)</span>
      <span aria-hidden="true"> · </span>
      <span>Azam Farooq Khan (Frontend)</span>
    </p>
  )
}
