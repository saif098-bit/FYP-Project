import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi } from '../api/auth'
import { ApiError } from '../api/client'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { PasswordField } from '../components/PasswordField'
import { useAuth } from '../context/AuthContext'
import { validateConfirm, validatePassword } from '../utils/validation'
import { ageLabel, dateTime, label, savedPeriod, savePeriod, useAdminData,
  type Analytics, type Audit, type Event, type Overview, type Page, type SystemStatus } from './data'
import { Bars, EventsTable, JobsTable, Metric, Pagination, Panel, State, Status, Table, Title, Trend, useQuery } from './ui'

const periods = [7, 14, 30]
const metrics = [
  ['users', 'Registered users', 'user'], ['active_users', 'Active users', 'trend', 'Signed in within 30 days'],
  ['stories', 'Generated stories', 'book'], ['videos', 'Generated videos', 'film'],
  ['comics', 'Generated comics', 'image'], ['generations', 'AI generation requests', 'layers'], ['failed', 'Failed requests', 'alert'],
]

export function OverviewPage() {
  const [days, setDays] = useState(savedPeriod)
  const result = useAdminData<Overview>(`/overview?days=${days}`)
  return <><Title name="Overview" detail="Track enrollment, learning content, and generation activity." actions={<label className="adm-select-inline">Trend period
    <select value={days} onChange={event => setDays(Number(event.target.value))}>{periods.map(period => <option key={period} value={period}>Last {period} days</option>)}</select></label>} />
    <State {...result} retry={result.refresh}>{result.data && <>
      <div className="adm-metrics overview-metrics">{metrics.map(([key, title, icon, note]) => <Metric key={key} title={title} number={result.data!.metrics[key]} icon={icon} note={note} />)}</div>
      <div className="adm-grid two">
        <Panel title="User registrations"><Trend days={result.data.trend} series={[{ key: 'users', name: 'Registered' }]} /></Panel>
        <Panel title="Generation activity"><Trend days={result.data.trend} series={[{ key: 'completed', name: 'Completed' }, { key: 'failed', name: 'Failed' }]} /></Panel>
        <Panel title="Video and comic output"><Trend days={result.data.trend} series={[{ key: 'videos', name: 'Videos' }, { key: 'comics', name: 'Comics' }]} /></Panel>
        <Panel title="Generation status" extra={<span className="adm-muted">All time</span>}><Bars rows={Object.entries(result.data.statuses).map(([value, count]) => ({ label: label(value), count }))} /></Panel>
      </div>
      <div className="adm-grid two">
        <Panel title="Recent registrations" extra={<Link to="/admin/users">View accounts</Link>}><Table description="Recent registrations" columns={['Account', 'Status', 'Registered']} rows={result.data.registrations.map(account => ({
          key: account.id, cells: [<Link className="adm-record" to={`/admin/users/${account.id}`}>{account.name}<small>{account.email}</small></Link>, <Status value={account.status} />, dateTime(account.created_at)],
        }))} /></Panel>
        <Panel title="Recent generations" extra={<Link to="/admin/generations">View runs</Link>}><JobsTable jobs={result.data.recent_jobs} /></Panel>
      </div>
    </>}</State></>
}

export function ContentAnalytics() {
  const result = useAdminData<Analytics>('/analytics')
  return <><Title name="Content Analytics" detail="See what has been generated and how learners respond to activities." />
    <State {...result} retry={result.refresh}>{result.data && <div className="adm-grid two">
      <Panel title="Learning topics"><Bars rows={result.data.topics} /></Panel>
      <Panel title="Stories by age group"><Bars rows={result.data.ages.map(row => ({ ...row, label: ageLabel(row.label) }))} /></Panel>
      <Panel title="Learning objectives"><Bars rows={result.data.objectives} /></Panel>
      <Panel title="Learning materials" extra={<span className="adm-muted">Stories with each output</span>}><Bars rows={[
        ...Object.entries(result.data.materials).map(([key, count]) => ({ label: key === 'comic_page' ? 'Comic' : label(key), count })),
        { label: 'Activities', count: result.data.quiz_stories },
      ]} /></Panel>
      <Panel title="Recorded activity outcomes"><Bars rows={result.data.quiz_outcomes.map(row => ({ ...row, label: label(row.label) }))} />
        <p className="adm-muted">These counts reflect recorded activity responses. Video views are excluded.</p></Panel>
    </div>}</State></>
}

export function SystemMonitoring() {
  const result = useAdminData<SystemStatus>('/system')
  return <><Title name="System Monitoring" detail="Check service readiness and recent generation failures." actions={<Button variant="secondary" onClick={result.refresh}>Refresh checks</Button>} />
    <State {...result} retry={result.refresh}>{result.data && <>
      <Panel title="Service health" extra={<span className="adm-muted">Checked {dateTime(result.data.checked_at)}</span>}>
        <Table description="Service readiness" columns={['Service', 'Status', 'Evidence']} rows={[
          { key: 'api', cells: ['Backend API', <Status value={result.data.backend} />, 'Authenticated request answered'] },
          { key: 'db', cells: ['PostgreSQL', <Status value={result.data.database} />, 'Connection query answered'] },
          { key: 'n8n', cells: ['n8n', <Status value={result.data.workflow} />, 'Readiness endpoint on the configured instance'] },
          { key: 'callback', cells: ['Most recent workflow callback', dateTime(result.data.last_callback), 'Stored generation event'] },
        ]} />
      </Panel>
      <div className="adm-grid two"><Metric title="Queued requests" number={result.data.queued} icon="clock" />
        <Metric title="Dispatched or running" number={result.data.running} icon="layers" /></div>
      <Panel title="Recent failed requests"><JobsTable jobs={result.data.recent_failures} showError />
        <p className="adm-muted">Provider diagnostics are summarized here. Machine and container logs remain in the host environment.</p></Panel>
    </>}</State></>
}

export function ActivityLogs() {
  const query = useQuery(['source'])
  const [params, setParams] = useSearchParams()
  const source = params.get('source') === 'workflow' ? 'workflow' : 'admin'
  const result = useAdminData<Page<Event | Audit>>(`/logs?${query}`)
  return <><Title name="Activity Logs" detail="Review administrative changes and recorded workflow callbacks." />
    <Panel title="Event history" extra={<label className="adm-select-inline">Source <select value={source} onChange={event => setParams({ source: event.target.value })}>
      <option value="admin">Administrative actions</option><option value="workflow">Workflow callbacks</option></select></label>}>
      <State {...result} retry={result.refresh}>{result.data && <>
        {source === 'workflow' ? <EventsTable events={result.data.items as Event[]} /> : <Table description="Administrative audit log" columns={['Action', 'Administrator', 'Account', 'Recorded']}
          rows={(result.data.items as Audit[]).map(entry => ({ key: entry.id, cells: [label(entry.action), entry.actor ?? 'Server operator',
            entry.target_id ? <Link to={`/admin/users/${entry.target_id}`}>{entry.target ?? 'Account'}</Link> : '—', dateTime(entry.created_at)] }))} />}
        <Pagination data={result.data} />
      </>}</State>
    </Panel></>
}

export function AdminSettings() {
  const { user } = useAuth()
  const [days, setDays] = useState(savedPeriod)
  const [feedback, setFeedback] = useState<'success' | 'error'>()
  return <><Title name="Settings" detail="Your administrator account and dashboard preferences." />
    <div className="adm-grid two"><Panel title="Administrator profile"><dl className="adm-facts">
      <div><dt>Name</dt><dd>{user?.name}</dd></div><div><dt>Email</dt><dd>{user?.email}</dd></div>
      <div><dt>Role</dt><dd>Administrator</dd></div></dl>
      <p className="adm-muted">Each sign-in is verified with a code sent to this email address.</p>
    </Panel><Panel title="Overview preferences"><form className="adm-settings" onSubmit={event => {
      event.preventDefault()
      try { savePeriod(days); setFeedback('success') } catch { setFeedback('error') }
    }}><label>Default trend period<select value={days} onChange={event => { setDays(Number(event.target.value)); setFeedback(undefined) }}>
      {periods.map(period => <option key={period} value={period}>Last {period} days</option>)}</select></label>
      <Button type="submit">Save preference</Button>
      {feedback && <Alert kind={feedback}>{feedback === 'success' ? 'Preference saved in this browser.' : 'This browser could not store the preference.'}</Alert>}
    </form></Panel><Panel title="Change password"><AdminPasswordForm /></Panel></div>
  </>
}

function AdminPasswordForm() {
  const { setUser } = useAuth()
  const navigate = useNavigate()
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [fields, setFields] = useState<Record<string, string | undefined>>({})

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    const invalid = { current_password: current ? undefined : 'Enter your current password.',
      password: validatePassword(password) ?? undefined, confirm_password: validateConfirm(password, confirm) ?? undefined }
    setFields(invalid)
    if (Object.values(invalid).some(Boolean)) return
    setBusy(true)
    try {
      const result = await authApi.changeAdminPassword({ current_password: current, password, confirm_password: confirm })
      setUser(null)
      navigate('/admin/sign-in', { replace: true, state: { notice: result.message } })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setUser(null)
        navigate('/admin/sign-in', { replace: true })
        return
      }
      if (err instanceof ApiError) setFields(err.fields ?? {})
      setError(err instanceof ApiError ? err.message : 'Could not change your password.')
    } finally {
      setBusy(false)
    }
  }

  return <form className="adm-settings" noValidate onSubmit={submit}>
    <p className="adm-muted">Changing your password signs you out on all devices.</p>
    {error && <Alert kind="error">{error}</Alert>}
    <PasswordField label="Current password" autoComplete="current-password" value={current} error={fields.current_password}
      onChange={event => setCurrent(event.target.value)} disabled={busy} />
    <PasswordField label="New password" autoComplete="new-password" value={password} error={fields.password}
      onChange={event => setPassword(event.target.value)} disabled={busy} />
    <PasswordField label="Confirm new password" autoComplete="new-password" value={confirm} error={fields.confirm_password}
      onChange={event => setConfirm(event.target.value)} disabled={busy} />
    <Button type="submit" loading={busy}>Update password</Button>
  </form>
}
