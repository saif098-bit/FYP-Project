import type { FormEvent, ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import type { ApiError } from '../api/client'
import { dateTime, formatNumber, label, stageLabel, type Bucket, type Day, type Event, type Job, type Page } from './data'

export function Title({ name, detail, actions }: { name: string; detail?: string; actions?: ReactNode }) {
  return <div className="adm-title"><div><h1>{name}</h1>{detail && <p>{detail}</p>}</div>{actions}</div>
}

export function Panel({ title, children, extra }: { title: string; children: ReactNode; extra?: ReactNode }) {
  return <section className="adm-panel"><div className="adm-panel-head"><h2>{title}</h2>{extra}</div>{children}</section>
}

export function State({ loading, error, retry, children }: { loading?: boolean; error?: ApiError; retry: () => void; children: ReactNode }) {
  if (loading) return <div className="adm-skeleton" role="status"><span className="sr-only">Loading records</span><div /><div /><div /></div>
  if (error) return <div className="adm-error"><Alert kind="error">{error.message}</Alert>
    {error.status === 401 ? <Link className="btn btn-secondary" to="/admin/sign-in">Sign in</Link> : <Button variant="secondary" onClick={retry}>Try again</Button>}</div>
  return <>{children}</>
}

export function Empty({ text = 'No records match these filters.' }: { text?: string }) {
  return <div className="adm-empty"><Icon name="layers" /><p>{text}</p></div>
}

export function Status({ value }: { value: string }) {
  const tone = ['completed', 'active', 'ready'].includes(value) ? 'good' : ['failed', 'inactive', 'unavailable'].includes(value)
    ? 'bad' : ['queued', 'running', 'started', 'unverified', 'dispatched', 'generating'].includes(value) ? 'progress' : 'neutral'
  return <span className={`adm-status ${tone}`}>{label(value)}</span>
}

export function Table({ columns, rows, description, empty }: { columns: string[]; rows: { key: string; cells: ReactNode[] }[]; description: string; empty?: string }) {
  if (!rows.length) return <Empty text={empty} />
  return <div className="adm-table-wrap" tabIndex={0} role="region" aria-label={description}>
    <table className="adm-table"><thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
      <tbody>{rows.map(({ key, cells }) => <tr key={key}>{cells.map((cell, index) => <td key={columns[index]}><span className="adm-cell-title" aria-hidden="true">{columns[index]}</span><div>{cell}</div></td>)}</tr>)}</tbody>
    </table>
  </div>
}

export function JobsTable({ jobs, showError = false }: { jobs: Job[]; showError?: boolean }) {
  const cols = ['Story', 'Account', 'Status', 'Stage', ...(showError ? ['Failure details'] : []), 'Submitted']
  return <Table description="Generation requests" columns={cols} rows={jobs.map(job => ({ key: job.id, cells: [
    <Link className="adm-record" to={`/admin/generations/${job.id}`}>{job.title}{job.execution_id && <small>n8n #{job.execution_id}</small>}</Link>,
    <Link to={`/admin/users/${job.user_id}`}>{job.owner}</Link>, <Status value={job.status} />,
    stageLabel(job.error?.stage || job.current_stage), ...(showError ? [job.error?.message ?? '—'] : []), dateTime(job.created_at),
  ] }))} />
}

export function EventsTable({ events }: { events: Event[] }) {
  return <Table description="Workflow events" columns={['Stage', 'State', 'Attempt', 'Recorded']} rows={events.map(event => ({ key: event.id, cells: [
    event.job_id ? <Link className="adm-record" to={`/admin/generations/${event.job_id}`}>{stageLabel(event.stage)}<small>{event.title}</small></Link> : stageLabel(event.stage),
    <Status value={event.state} />, event.attempt, dateTime(event.created_at),
  ] }))} />
}

type Field = { name: string; label: string; type?: 'search' | 'date'; options?: [string, string][] }
export const dates: Field[] = [{ name: 'start', label: 'From date (UTC)', type: 'date' }, { name: 'end', label: 'Through date (UTC)', type: 'date' }]

export function Filters({ fields, keep }: { fields: Field[]; keep?: string }) {
  const [params, setParams] = useSearchParams()
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next = new URLSearchParams()
    if (keep && params.has(keep)) next.set(keep, params.get(keep)!)
    for (const [key, value] of new FormData(event.currentTarget)) if (String(value).trim()) next.set(key, String(value).trim())
    setParams(next)
  }
  const fieldKey = fields.map(field => params.get(field.name)).join('|')
  return <form key={fieldKey} className="adm-filters" onSubmit={submit} aria-label="Filters">
    {fields.map(field => <label key={field.name}>{field.label}{field.options
      ? <select name={field.name} defaultValue={params.get(field.name) ?? ''}><option value="">All</option>{field.options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select>
      : <input name={field.name} type={field.type ?? 'search'} maxLength={150} defaultValue={params.get(field.name) ?? ''} />}</label>)}
    <div className="adm-filter-actions"><Button type="submit">Apply filters</Button>
      <Button variant="secondary" type="button" onClick={() => setParams(keep && params.has(keep) ? { [keep]: params.get(keep)! } : {})}>Clear</Button></div>
  </form>
}

export function Pagination({ data }: { data: Page<unknown> }) {
  const [params, setParams] = useSearchParams()
  const end = Math.min(data.page * data.page_size, data.total)
  if (!data.total) return null
  function go(page: number) { const value = new URLSearchParams(params); value.set('page', String(page)); setParams(value) }
  return <div className="adm-pagination"><span>{data.items.length ? `${(data.page - 1) * data.page_size + 1}–${end}` : '0'} of {formatNumber(data.total)}</span>
    <div><Button variant="secondary" disabled={data.page <= 1} onClick={() => go(data.page - 1)}>Previous</Button>
      <Button variant="secondary" disabled={end >= data.total} onClick={() => go(data.page + 1)}>Next</Button></div></div>
}

export function useQuery(keys: string[]) {
  const [params] = useSearchParams()
  return new URLSearchParams([...params].filter(([key]) => ['page', ...keys].includes(key))).toString()
}

export function Metric({ title, number, icon, note }: { title: string; number: number; icon: string; note?: string }) {
  return <div className="adm-metric"><div><Icon name={icon} size={18} /><span>{title}</span></div><strong>{formatNumber(number)}</strong>{note && <small>{note}</small>}</div>
}

export function Trend({ days, series }: { days: Day[]; series: { key: Exclude<keyof Day, 'date'>; name: string }[] }) {
  const max = Math.max(1, ...days.flatMap(day => series.map(line => day[line.key])))
  if (!days.some(day => series.some(line => day[line.key]))) return <Empty text="No activity in the selected period." />
  const shortDate = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
  return <div className="adm-trend">
    <div className="adm-legend">{series.map((line, i) => <span key={line.key}><i className={`series-${i}`} />{line.name}</span>)}</div>
    <div className="adm-plot" aria-hidden="true">{days.map(day => <div key={day.date} title={`${shortDate(day.date)} · ${series.map(line => `${line.name} ${day[line.key]}`).join(' · ')}`}>
      {series.map((line, i) => <i key={line.key} className={`series-${i}`} style={{ height: `${100 * day[line.key] / max}%` }} />)}</div>)}</div>
    <div className="adm-axis"><span>{shortDate(days[0].date)}</span><span>UTC</span><span>{shortDate(days[days.length - 1].date)}</span></div>
    <details className="adm-chart-table"><summary>View chart data</summary><Table description="Daily chart values" columns={['Date', ...series.map(line => line.name)]} rows={days.map(day => ({ key: day.date, cells: [shortDate(day.date), ...series.map(line => day[line.key])] }))} /></details>
  </div>
}

export function Bars({ rows }: { rows: Bucket[] }) {
  const max = Math.max(1, ...rows.map(row => row.count))
  if (!rows.length) return <Empty text="No activity recorded." />
  return <ul className="adm-bars">{rows.map(row => <li key={row.label}><div><span>{row.label}</span><strong>{formatNumber(row.count)}</strong></div>
    <div className="adm-track" aria-hidden="true"><i style={{ width: `${100 * row.count / max}%` }} /></div></li>)}</ul>
}
