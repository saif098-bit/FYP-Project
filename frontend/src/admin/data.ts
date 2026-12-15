import { useEffect, useState } from 'react'
import { ApiError, request } from '../api/client'
import { useAuth } from '../context/AuthContext'

export interface Page<T> { items: T[]; total: number; page: number; page_size: number }
export interface Account {
  id: string; name: string; email: string; role: 'admin' | 'user'; status: string; active: boolean;
  created_at: string; last_login_at: string | null; verified_at: string | null; stories: number;
}
export interface AccountNotification { status: 'sent' | 'failed' | 'not_sent'; reason?: string }
export interface UpdatedAccount extends Account { notification: AccountNotification }
export interface StoryRecord {
  id: string; title: string; topic: string; age_group: string; status: string; user_id: string;
  owner: string; owner_email: string; created_at: string; updated_at: string;
}
export interface Job {
  id: string; story_id: string; title: string; user_id: string; owner: string; status: string; attempt: number;
  current_stage: string | null; created_at: string; started_at: string | null; finished_at: string | null;
  execution_id: string | null; stage_state: Record<string, string>;
  error: { code: string; message: string; stage: string | null; retryable: boolean } | null;
}
export interface Event { id: string; stage: string; state: string; created_at: string; attempt: number;
  step_current: number | null; step_total: number | null; job_id?: string; title?: string }
export interface Audit { id: string; action: string; created_at: string; actor: string | null;
  target: string | null; target_id: string | null }
export interface UserDetail {
  user: Account; recent_jobs: Job[]; story_counts: Record<string, number>; job_counts: Record<string, number>;
}
export interface Media { kind: string; index: number; path: string; size: number }
export interface StoryDetail { story: StoryRecord; objectives: string[]; notes: string | null; recent_jobs: Job[]; assets: Media[];
  content: { characters?: { name: string; role?: string; description?: string }[];
    scenes?: { scene_number: number; text: string }[]; final_answer?: string; key_facts?: string[];
    quiz?: { activities: { kind: string; prompt: string }[] } } | null }
export interface Bucket { label: string; count: number }
export interface Day { date: string; users: number; completed: number; failed: number; videos: number; comics: number }
export interface Overview { metrics: Record<string, number>; trend: Day[]; statuses: Record<string, number>;
  registrations: Account[]; recent_jobs: Job[] }
export interface Analytics { topics: Bucket[]; ages: Bucket[]; objectives: Bucket[];
  materials: Record<string, number>; quiz_stories: number; quiz_outcomes: Bucket[] }
export interface SystemStatus { backend: string; database: string; workflow: string; checked_at: string;
  last_callback: string | null; running: number; queued: number; recent_failures: Job[] }
export interface Notifications { count: number; items: Job[] }
export interface JobDetail { job: Job; stages: string[]; events: Event[] }

export function useAdminData<T>(path: string): { data?: T; error?: ApiError; loading: boolean; refresh: () => void } {
  const { setUser } = useAuth()
  const [version, setVersion] = useState(0)
  const [state, setState] = useState<{ path: string; version: number; data?: T; error?: ApiError }>({ path: '', version: -1 })
  useEffect(() => {
    const controller = new AbortController()
    request<T>(`/admin${path}`, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setState({ path, version, data }) })
      .catch(error => {
        if (controller.signal.aborted) return
        if (error instanceof ApiError && error.status === 401) setUser(null)
        setState({ path, version, error })
      })
    return () => controller.abort()
  }, [path, version, setUser])
  const refresh = () => setVersion(value => value + 1)
  if (state.path !== path || state.version !== version) return { refresh, loading: true }
  return { data: state.data, error: state.error, refresh, loading: false }
}

export const updateAccount = (id: string, active: boolean) =>
  request<UpdatedAccount>(`/admin/users/${id}/status`, { method: 'PUT', body: { active } })

export const updateUser = (id: string, account: { name: string; email: string }) =>
  request<UpdatedAccount>(`/admin/users/${id}`, { method: 'PUT', body: account })

export const resetUserPassword = (id: string, password: string, confirm_password: string) =>
  request<{ message: string; notification: AccountNotification }>(
    `/admin/users/${id}/password`, { method: 'POST', body: { password, confirm_password } })

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
export const dateTime = (value: string | null) => value ? dateFormat.format(new Date(value)) : '—'
export const formatNumber = (value: number) => value.toLocaleString()
export const label = (value: string) => value.replaceAll('_', ' ').replace(/^./, letter => letter.toUpperCase())
export const ageLabel = (age: string) => `${age.replace('-', '–')} years`
export const stageLabel = (stage: string | null) => ({ planning: 'Story planning', script: 'Scene script', characters: 'Characters',
  images: 'Scene images', comic: 'Comic', narration: 'Narration', video: 'Video' }[stage ?? ''] ?? (stage ? label(stage) : '—'))

const periodKey = 'storyspark-admin-overview-period'
export function savedPeriod() {
  try {
    const value = Number(localStorage.getItem(periodKey))
    if ([7, 14, 30].includes(value)) return value
  } catch { /* Local preference storage may be disabled. */ }
  return 14
}
export const savePeriod = (days: number) => localStorage.setItem(periodKey, String(days))
