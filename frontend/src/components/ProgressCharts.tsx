import './ProgressCharts.css'

const outcomes = [
  ['independent', 'Independent', '#10745e'],
  ['with practice', 'With practice', '#f2b849'],
  ['reviewed', 'Reviewed', '#72c7b0'],
  ['skipped', 'Skipped', '#8997ac'],
]
type Response = {outcome: string; recorded_at: string}
const dateLabel = new Intl.DateTimeFormat('en', {month:'short', day:'numeric', year:'numeric'})

export function ProgressCharts({results}: {results: Response[]}) {
  if (!results.length) return null
  const counts = outcomes.map(([key,label,color]) => ({
    label, color, count: results.filter(item => item.outcome === key).length,
  }))
  let end = 0
  const stops = counts.map(({count,color}) => {
    const start = end
    end += 100 * count / results.length
    return color + ' ' + start + '% ' + end + '%'
  })
  const dates = results.map(r => new Date(r.recorded_at)).filter(d => Number.isFinite(d.getTime()))
  const last = new Date(Math.max(...dates.map(d => d.getTime())))
  const days = dates.length ? Array.from({length:7}, (_,i) => {
    const day = new Date(last)
    day.setDate(last.getDate() - 6 + i)
    return {day, count:dates.filter(d => d.toDateString() === day.toDateString()).length}
  }) : []
  const max = Math.max(1,...days.map(d => d.count))
  return <section className="progress-charts" aria-label="Latest results for the selected filters">
    <article>
      <h2>Activity outcomes</h2>
      <p>Latest result per activity and learner</p>
      <div className="outcome-body">
        <div className="outcome-ring" style={{background:'conic-gradient('+stops.join(',')+')'}}>
          <div><strong>{results.length}</strong>{results.length === 1 ? 'result' : 'results'}</div>
        </div>
        <dl>{counts.map(({label,color,count}) => <div key={label}>
          <dt><i style={{background:color}}/>{label}</dt><dd>{count}</dd>
        </div>)}</dl>
      </div>
    </article>
    {days.length > 0 && <article>
      <h2>Results by day</h2>
      <p>{dateLabel.formatRange(days[0].day, last)}</p>
      <ol>{days.map(({day,count}) => <li key={day.toDateString()} aria-label={dateLabel.format(day) + ', ' + count + ' results'}>
        <b>{count}</b><span style={{height: 88 * count / max}}/>
        {day.toLocaleDateString('en',{weekday:'short'})}
      </li>)}</ol>
    </article>}
  </section>
}
