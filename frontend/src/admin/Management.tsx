import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { API_BASE_URL } from '../config/env'
import { ageLabel, dateTime, label, resetUserPassword, stageLabel, updateAccount, updateUser, useAdminData, type Account, type Job, type JobDetail,
  type AccountNotification, type Page, type StoryDetail, type StoryRecord, type UserDetail } from './data'
import { dates, Empty, EventsTable, Filters, JobsTable, Metric, Pagination, Panel, State, Status, Table, Title, useQuery } from './ui'

const jobStatuses: [string, string][] = ['queued', 'dispatched', 'running', 'completed', 'failed', 'cancelled'].map(value => [value, label(value)])
const stages: [string, string][] = ['planning', 'characters', 'script', 'images', 'comic', 'narration', 'video'].map(value => [value, stageLabel(value)])

export function AccountTable({ accounts }: { accounts: Account[] }) {
  return <Table description="User accounts" columns={['Account', 'Status', 'Completed stories', 'Registered', 'Last sign-in']} rows={accounts.map(account => ({
    key: account.id, cells: [<Link className="adm-record" to={`/admin/users/${account.id}`}>{account.name}<small>{account.email}</small></Link>,
      <Status value={account.status} />, account.stories, dateTime(account.created_at), dateTime(account.last_login_at)],
  }))} />
}

export function Users() {
  const query = useQuery(['q', 'status', 'start', 'end'])
  const result = useAdminData<Page<Account>>(`/users?${query}`)
  return <><Title name="User Management" detail="Find accounts, review activity, and manage access." />
    <Panel title="Registered accounts"><Filters fields={[{ name: 'q', label: 'Name or email' }, { name: 'status', label: 'Account status', options: [['active', 'Active'], ['inactive', 'Inactive'], ['unverified', 'Unverified']] }, ...dates]} />
      <State {...result} retry={result.refresh}>{result.data && <><AccountTable accounts={result.data.items} /><Pagination data={result.data} /></>}</State>
    </Panel></>
}

export function UserProfile() {
  const { id } = useParams()
  const result = useAdminData<UserDetail>(`/users/${id}`)
  const [confirm, setConfirm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<{ text: string; error: boolean }>()
  const data = result.data
  const user = data?.user
  async function change(account: Account) {
    setSaving(true)
    setNotice(undefined)
    try {
      const updated = await updateAccount(account.id, !account.active)
      const delivery = notificationNotice(updated.notification)
      const statusText = updated.notification.reason === 'no_changes'
        ? 'Account access was unchanged.'
        : updated.active ? 'Account access enabled.' : 'Account access deactivated.'
      setNotice({ text: `${statusText} ${delivery.text}`,
        error: delivery.error })
      result.refresh()
    } catch (error) {
      setNotice({ text: error instanceof ApiError
        ? Object.values(error.fields ?? {})[0] ?? error.message : 'The account could not be updated.', error: true })
    } finally { setSaving(false); setConfirm(false) }
  }
  async function saveAccount(name: string, email: string) {
    if (!user) return false
    setSaving(true)
    setNotice(undefined)
    try {
      const updated = await updateUser(user.id, { name, email })
      const accountText = updated.notification.reason === 'no_changes'
        ? 'Account details were unchanged.'
        : updated.email !== user.email
        ? 'Account details updated. The new email address must be verified before the user can sign in.'
        : 'Account details updated.'
      const delivery = notificationNotice(updated.notification)
      setNotice({ text: `${accountText} ${delivery.text}`, error: delivery.error })
      result.refresh()
      return true
    } catch (error) {
      setNotice({ text: error instanceof ApiError ? error.message : 'The account could not be updated.', error: true })
      return false
    } finally { setSaving(false) }
  }
  async function resetPassword(password: string, confirmPassword: string) {
    if (!user) return false
    setSaving(true)
    setNotice(undefined)
    try {
      const response = await resetUserPassword(user.id, password, confirmPassword)
      const delivery = notificationNotice(response.notification)
      setNotice({ text: `${response.message} ${delivery.text}`, error: delivery.error })
      result.refresh()
      return true
    } catch (error) {
      setNotice({ text: error instanceof ApiError
        ? Object.values(error.fields ?? {})[0] ?? error.message : 'The password could not be reset.', error: true })
      return false
    } finally { setSaving(false) }
  }
  return <><Link className="adm-back" to="/admin/users">← User Management</Link><Title name={user?.name ?? 'User account'} detail={user?.email} />
    {notice && <Alert kind={notice.error ? 'error' : 'success'}>{notice.text}</Alert>}
    <State {...result} retry={result.refresh}>{user && data && <>
      <div className="adm-metrics">
        <Metric title="Completed stories" number={user.stories} icon="book" />
        <Metric title="Failed stories" number={data.story_counts.failed ?? 0} icon="alert" />
        <Metric title="Generation requests" number={Object.values(data.job_counts).reduce((total, value) => total + value, 0)} icon="layers" />
        <Metric title="Failed requests" number={data.job_counts.failed ?? 0} icon="alert" />
      </div>
      {user.role === 'user' && <>
        <AccountEditor key={user.id} user={user} saving={saving} onSave={saveAccount} />
        <PasswordResetForm key={`${user.id}-password`} saving={saving} onReset={resetPassword} />
      </>}
      <Panel title="Account details" extra={<Status value={user.status} />}>
        <dl className="adm-facts"><div><dt>Role</dt><dd>{label(user.role)}</dd></div><div><dt>Registered</dt><dd>{dateTime(user.created_at)}</dd></div>
          <div><dt>Email verified</dt><dd>{dateTime(user.verified_at)}</dd></div><div><dt>Last sign-in</dt><dd>{dateTime(user.last_login_at)}</dd></div>
          <div><dt>Story drafts</dt><dd>{data.story_counts.draft ?? 0}</dd></div>
          <div><dt>Stories queued or generating</dt><dd>{(data.story_counts.queued ?? 0) + (data.story_counts.generating ?? 0)}</dd></div></dl>
        <div className="adm-panel-actions"><Link className="btn btn-secondary" to={`/admin/stories?user_id=${user.id}`}>View stories</Link><Link className="btn btn-secondary" to={`/admin/storage?user_id=${user.id}`}>Manage media</Link>
          {user.role === 'user' && <Button variant="secondary" className={user.active ? 'adm-deactivate' : undefined} onClick={() => setConfirm(true)}>{user.active ? 'Deactivate account' : 'Enable account'}</Button>}</div>
      </Panel>
      <Panel title="Recent generations" extra={<Link to={`/admin/generations?user_id=${user.id}`}>View all requests</Link>}>
        <JobsTable jobs={data.recent_jobs} showError />
      </Panel>
      <ConfirmDialog open={confirm} title={user.active ? 'Deactivate account?' : 'Enable account?'}
        message={user.active ? `${user.name} will be signed out. Their stories and learning records will be retained.` : `${user.name} can sign in again after email verification. Previous sessions stay revoked.`}
        confirmLabel={user.active ? 'Deactivate account' : 'Enable account'} busy={saving} onCancel={() => setConfirm(false)} onConfirm={() => void change(user)} />
    </>}</State></>
}

function notificationNotice(notification: AccountNotification) {
  if (notification.status === 'sent') {
    return { text: 'A security notification was sent to the user’s verified contact.', error: false }
  }
  if (notification.status === 'failed') {
    return { text: 'The account change succeeded, but its security notification could not be delivered.', error: true }
  }
  if (notification.reason === 'no_changes') {
    return { text: 'No security notification was needed because nothing changed.', error: false }
  }
  return { text: 'No security notification was sent because the user has no verified contact address.', error: true }
}

function AccountEditor({ user, saving, onSave }: {
  user: Account; saving: boolean; onSave: (name: string, email: string) => Promise<boolean>
}) {
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (await onSave(name, email)) {
      setName(name.trim().replace(/\s+/g, ' '))
      setEmail(email.trim().toLowerCase())
    }
  }
  return <Panel title="Edit account information">
    <form className="adm-settings" onSubmit={event => void submit(event)}>
      <label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={80}
        value={name} onChange={event => setName(event.target.value)} /></label>
      <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254}
        value={email} onChange={event => setEmail(event.target.value)} /></label>
      <Button type="submit" disabled={saving}>Save account information</Button>
    </form>
  </Panel>
}

function PasswordResetForm({ saving, onReset }: {
  saving: boolean; onReset: (password: string, confirmPassword: string) => Promise<boolean>
}) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (await onReset(password, confirmPassword)) {
      setPassword('')
      setConfirmPassword('')
    }
  }
  return <Panel title="Reset user password">
    <form className="adm-settings" onSubmit={event => void submit(event)}>
      <p className="adm-muted">Use at least 8 characters, including uppercase, lowercase, and a number. The user’s existing sessions will be signed out.</p>
      <label>New password<input type="password" autoComplete="new-password" required minLength={8} maxLength={72}
        value={password} onChange={event => setPassword(event.target.value)} /></label>
      <label>Confirm new password<input type="password" autoComplete="new-password" required minLength={8} maxLength={72}
        value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} /></label>
      <Button type="submit" disabled={saving}>Reset password</Button>
    </form>
  </Panel>
}

export function Stories() {
  const query = useQuery(['q', 'owner', 'user_id', 'topic', 'age', 'status', 'start', 'end'])
  const result = useAdminData<Page<StoryRecord>>(`/stories?${query}`)
  return <><Title name="Story Management" detail="Inspect story briefs, generation status, and saved media." />
    <Panel title="Story library" extra={new URLSearchParams(query).has('user_id') ? <Link to="/admin/stories">View all accounts</Link> : undefined}>
      <Filters keep="user_id" fields={[{ name: 'q', label: 'Story title' }, { name: 'owner', label: 'Owner name or email' }, { name: 'topic', label: 'Topic' },
        { name: 'age', label: 'Age group', options: [['5-7', '5–7 years'], ['7-11', '7–11 years']] },
        { name: 'status', label: 'Story status', options: ['draft', 'queued', 'generating', 'completed', 'failed'].map(value => [value, label(value)]) }, ...dates]} />
      <State {...result} retry={result.refresh}>{result.data && <>
        <Table description="Stories" columns={['Story', 'Owner', 'Age group', 'Status', 'Created']} rows={result.data.items.map(story => ({ key: story.id, cells: [
          <Link className="adm-record" to={`/admin/stories/${story.id}`}>{story.title}<small>{story.topic}</small></Link>,
          <Link to={`/admin/users/${story.user_id}`}>{story.owner}</Link>, ageLabel(story.age_group), <Status value={story.status} />, dateTime(story.created_at),
        ] }))} /><Pagination data={result.data} /></>}</State></Panel></>
}

export function StoryProfile() {
  const { id } = useParams()
  const result = useAdminData<StoryDetail>(`/stories/${id}`)
  const data = result.data
  const story = data?.story
  const video = data?.assets.find(asset => asset.kind === 'video')
  return <><Link className="adm-back" to="/admin/stories">← Story Management</Link><Title name={story?.title ?? 'Story details'} detail={story?.topic} />
    <State {...result} retry={result.refresh}>{data && story && <>
      <Panel title="Story brief" extra={<Status value={story.status} />}>
        <dl className="adm-facts"><div><dt>Owner</dt><dd><Link to={`/admin/users/${story.user_id}`}>{story.owner}</Link></dd></div>
          <div><dt>Age group</dt><dd>{ageLabel(story.age_group)}</dd></div><div><dt>Created</dt><dd>{dateTime(story.created_at)}</dd></div>
          <div><dt>Updated</dt><dd>{dateTime(story.updated_at)}</dd></div></dl>
        {data.objectives.length > 0 && <><h3>Learning objectives</h3><ul className="adm-text-list">{data.objectives.map((item, i) => <li key={i}>{item}</li>)}</ul></>}
        {data.notes && <><h3>Creative direction</h3><p>{data.notes}</p></>}
      </Panel>
      {data.content && <div className="adm-grid two"><Panel title="Characters and scene text">
        {data.content.characters?.length ? <ul className="adm-text-list">{data.content.characters.map((person, i) => <li key={i}><strong>{person.name}</strong>{person.role && ` · ${person.role}`} {person.description}</li>)}</ul> : <p>No character descriptions were saved.</p>}
        {data.content.scenes?.length ? <ol className="adm-text-list">{data.content.scenes.map(scene => <li key={scene.scene_number}><strong>Scene {scene.scene_number}</strong> {scene.text}</li>)}</ol> : <p>No scene text was saved by this execution.</p>}
      </Panel><Panel title="Learning content">
        {data.content.final_answer && <p>{data.content.final_answer}</p>}
        {data.content.key_facts && <ul className="adm-text-list">{data.content.key_facts.map((fact, i) => <li key={i}>{fact}</li>)}</ul>}
        {data.content.quiz?.activities.length ? <><h3>Activities</h3><ol className="adm-text-list">{data.content.quiz.activities.map((activity, i) => <li key={i}>{activity.prompt}</li>)}</ol></> : <p>No activities were saved.</p>}
      </Panel></div>}
      <Panel title="Generated media">{data.assets.length ? <>
        {video && <video className="adm-video" controls preload="metadata" src={`${API_BASE_URL}${video.path}`} aria-label={`${story.title} video`} />}
        <div className="adm-media-grid">{data.assets.filter(asset => asset.kind !== 'video').map(asset => <figure key={`${asset.kind}:${asset.index}`}>
          <a href={`${API_BASE_URL}${asset.path}`} target="_blank" rel="noreferrer"><img loading="lazy" src={`${API_BASE_URL}${asset.path}`} alt={`${label(asset.kind)} ${asset.index || ''}`} /></a>
          <figcaption>{label(asset.kind)} {asset.index || ''}</figcaption></figure>)}</div>
      </> : <Empty text="No completed media has been saved for this story." />}</Panel>
      <Panel title="Recent generations"><JobsTable jobs={data.recent_jobs} showError /></Panel>
    </>}</State></>
}

export function Generations() {
  const query = useQuery(['q', 'status', 'stage', 'user_id', 'start', 'end'])
  const result = useAdminData<Page<Job>>(`/generations?${query}`)
  return <><Title name="AI Generation Monitoring" detail="Follow reported workflow stages and investigate failures." actions={<Button variant="secondary" onClick={result.refresh}>Refresh</Button>} />
    <Panel title="Generation requests" extra={new URLSearchParams(query).has('user_id') ? <Link to="/admin/generations">View all accounts</Link> : undefined}>
      <Filters keep="user_id" fields={[{ name: 'q', label: 'Story, account, or execution ID' }, { name: 'status', label: 'Generation status', options: jobStatuses }, { name: 'stage', label: 'Reported stage', options: stages }, ...dates]} />
      <State {...result} retry={result.refresh}>{result.data && <><JobsTable jobs={result.data.items} showError /><Pagination data={result.data} /></>}</State>
    </Panel></>
}

export function GenerationRun() {
  const { id } = useParams()
  const result = useAdminData<JobDetail>(`/generations/${id}`)
  const job = result.data?.job
  return <><Link className="adm-back" to="/admin/generations">← AI Generation Monitoring</Link>
    <Title name={job?.title ?? 'Generation details'} detail={job?.execution_id ? `n8n execution #${job.execution_id}` : undefined}
      actions={<Button variant="secondary" onClick={result.refresh}>Refresh</Button>} />
    <State {...result} retry={result.refresh}>{job && result.data && <>
      <Panel title="Run details" extra={<Status value={job.status} />}><dl className="adm-facts">
        <div><dt>Story</dt><dd><Link to={`/admin/stories/${job.story_id}`}>{job.title}</Link></dd></div>
        <div><dt>Account</dt><dd><Link to={`/admin/users/${job.user_id}`}>{job.owner}</Link></dd></div>
        <div><dt>Attempt</dt><dd>{job.attempt}</dd></div><div><dt>Submitted</dt><dd>{dateTime(job.created_at)}</dd></div>
        <div><dt>Started</dt><dd>{dateTime(job.started_at)}</dd></div><div><dt>Finished</dt><dd>{dateTime(job.finished_at)}</dd></div></dl>
        {job.error && <Alert kind="error">{job.error.message} {job.error.stage && `Stage: ${stageLabel(job.error.stage)}.`} {job.error.retryable && 'This request can be retried by its owner.'}</Alert>}
      </Panel>
      <Panel title="Reported stages"><ul className="adm-stages">{result.data.stages.map(stage => <li key={stage}><span>{stageLabel(stage)}</span><Status value={job.stage_state[stage] ?? 'unreported'} /></li>)}</ul>
      <p className="adm-muted">The workflow reports these stages through callbacks. It does not report separate quiz-agent events.</p></Panel>
      <Panel title="Latest workflow callbacks"><EventsTable events={result.data.events} /></Panel>
    </>}</State></>
}
