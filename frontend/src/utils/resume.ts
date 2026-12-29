import type { User } from '../types'
import { browserStore, parseStep } from './experience'

const key = (user: User) => 'lernova:last-page:' + user.id

// Never replay arbitrary URLs, form inputs, access tokens or admin links.
function safePage(value: string) {
  if (/^\/(dashboard|progress|history|stories(?:\/new)?)$/.test(value)) return value
  const match = value.match(/^(\/stories\/[\w-]+\/(?:learn|edit))(?:\?step=(\w+))?$/)
  if (!match) return null
  const step = parseStep(match[2])
  return match[1] + (step && match[1].endsWith('/learn') ? '?step=' + step : '')
}

export function rememberPage(user: User, path: string, query: string) {
  const step = parseStep(new URLSearchParams(query).get('step'))
  const page = safePage(path + (step && path.endsWith('/learn') ? '?step=' + step : ''))
  if (!page || user.role !== 'user') return
  try { browserStore()?.setItem(key(user), page) } catch { /* Storage may be disabled. */ }
}

export function resumePage(user: User) {
  if (user.role === 'admin') return '/admin'
  try { return safePage(browserStore()?.getItem(key(user)) ?? '') ?? '/dashboard' }
  catch { return '/dashboard' }
}

export function forgetPage(user: User) {
  try { browserStore()?.removeItem(key(user)) } catch { /* Sign-out still works. */ }
}
