import { Fragment, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { authApi } from '../api/auth'
import { ApiError } from '../api/client'
import type { User } from '../types'
import { forgetPage } from '../utils/resume'

interface AuthState {
  user: User | null
  loading: boolean
  setUser: (u: User | null) => void
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, updateUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [unavailable, setUnavailable] = useState(false)
  const request = useRef<AbortController | null>(null)
  const setUser = useCallback((next: User | null) => {
    request.current?.abort()
    request.current = null
    updateUser(next)
    setLoading(false)
    setUnavailable(false)
  }, [])

  const checkSession = useCallback(async () => {
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setUnavailable(false)
    for (const delay of [0, 500, 1500]) {
      if (delay) await new Promise(resolve => setTimeout(resolve, delay))
      if (controller.signal.aborted) return
      const attempt = new AbortController()
      const cancel = () => attempt.abort()
      controller.signal.addEventListener('abort', cancel)
      const timer = window.setTimeout(cancel, 10000)
      try {
        const current = await authApi.me(attempt.signal)
        if (controller.signal.aborted) return
        if (current?.id && (current.role === 'user' || current.role === 'admin')) {
          setUser(current)
          return
        }
      } catch (error) {
        if (controller.signal.aborted) return
        if (error instanceof ApiError) {
          if (error.status === 401 || error.status === 403) {
            setUser(null)
            return
          }
          if (error.status === 429) break
        }
      } finally {
        window.clearTimeout(timer)
        controller.signal.removeEventListener('abort', cancel)
      }
    }
    request.current = null
    setUnavailable(true)
  }, [setUser])

  useEffect(() => {
    const refresh = () => void checkSession()
    const visible = () => { if (document.visibilityState === 'visible') refresh() }
    const restored = (event: PageTransitionEvent) => { if (event.persisted) refresh() }
    refresh()
    window.addEventListener('online', refresh)
    window.addEventListener('pageshow', restored)
    document.addEventListener('visibilitychange', visible)
    return () => {
      request.current?.abort()
      request.current = null
      window.removeEventListener('online', refresh)
      window.removeEventListener('pageshow', restored)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [checkSession])

  const logout = useCallback(async () => {
    await authApi.logout()
    if (user) forgetPage(user)
    setUser(null)
  }, [user, setUser])

  const value = useMemo(() => ({ user, loading, setUser, logout }), [user, loading, setUser, logout])
  if (loading && unavailable) return <main className="splash">
    <section role="alert">
      <p>We couldn’t check your session. Check your connection and try again.</p>
      <button className="btn btn-primary" onClick={() => void checkSession()}>Try again</button>
    </section>
  </main>
  return <AuthContext.Provider value={value}>
    <Fragment key={user?.id ?? 'guest'}>{children}</Fragment>
  </AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
