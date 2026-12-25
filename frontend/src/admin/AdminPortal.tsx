import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { Logo } from '../components/Logo'
import { useAuth } from '../context/AuthContext'
import { usePageMeta } from '../hooks/usePageMeta'
import LoginPage from '../pages/LoginPage'
import { AdminSettings, ActivityLogs, ContentAnalytics, OverviewPage, SystemMonitoring } from './Insights'
import { Generations, GenerationRun, Stories, StoryProfile, UserProfile, Users } from './Management'
import { useAdminData, type Notifications } from './data'
import { Storage, CapacityAlert } from './Storage'
import './admin.css'

const navigation = [
  ['Overview', '', 'home'], ['User Management', 'users', 'user'], ['Story Management', 'stories', 'book'],
  ['AI Generation Monitoring', 'generations', 'layers'], ['Content Analytics', 'analytics', 'trend'],
  ['Storage', 'storage', 'layers'], ['System Monitoring', 'system', 'info'], ['Activity Logs', 'logs', 'clock'], ['Settings', 'settings', 'edit'],
]

function SignIn() {
  const { user, loading } = useAuth()
  if (loading) return <div className="splash" role="status">Checking your session…</div>
  return user ? <Navigate to="/admin" replace /> : <LoginPage admin />
}

function AdminGuard() {
  const { user, loading, logout } = useAuth()
  if (loading) return <div className="splash" role="status">Checking administrator access…</div>
  if (!user) return <Navigate to="/admin/sign-in" replace />
  if (user.role !== 'admin') return <main className="adm-access" id="main"><Logo to="/dashboard" height={46} />
    <h1>Administrator access required</h1><p>This account can open your Lernova AI workspace. Sign in with an authorized administrator account to manage the application.</p>
    <div className="adm-panel-actions"><Link className="btn btn-primary" to="/dashboard">Open my workspace</Link>
      <Button variant="secondary" onClick={() => void logout().catch(() => undefined)}>Switch account</Button></div></main>
  return <Outlet />
}

function Layout() {
  const { user, logout } = useAuth()
  const [menu, setMenu] = useState(false)
  const [signOutError, setSignOutError] = useState(false)
  const { pathname } = useLocation()
  const current = navigation.find(([, path]) => path === pathname.split('/')[2]) ?? navigation[0]
  usePageMeta(`${current[0]} | Administration`, 'Lernova AI administration workspace', true)
  const main = useRef<HTMLElement>(null)
  const navigate = useNavigate()
  const notifications = useAdminData<Notifications>('/notifications')
  useEffect(() => { setMenu(false); main.current?.focus({ preventScroll: true }); window.scrollTo(0, 0) }, [pathname])
  const signOut = async () => {
    try { await logout(); navigate('/admin/sign-in', { replace: true }) }
    catch { setSignOutError(true) }
  }

  return <div className="adm-shell"><a href="#admin-main" className="skip-link">Skip to content</a>
    <aside id="admin-navigation" className={`adm-sidebar${menu ? ' is-open' : ''}`} aria-label="Administration sidebar">
      <div className="adm-brand"><Logo to="/admin" height={42} tone="reversed" /><span>Administration</span></div>
      <nav aria-label="Admin navigation">{navigation.map(([title, path, icon]) => <NavLink key={title} to={path ? `/admin/${path}` : '/admin'} end={!path}>
        <Icon name={icon} size={18} /><span>{title}</span></NavLink>)}</nav>
      <Link className="adm-workspace" to="/dashboard"><Icon name="arrow-left" size={17} /> Lernova AI workspace</Link>
    </aside>
    <div className="adm-body"><header className="adm-top"><div className="adm-top-start">
      <Button className="adm-menu" variant="secondary" aria-expanded={menu} aria-controls="admin-navigation" aria-label={menu ? "Close administration menu" : "Open administration menu"} onClick={() => setMenu(value => !value)}>Menu</Button>
      <span><span className="admin-path">Admin portal ─ </span>{current[0]}</span></div>
      <div className="adm-top-end"><details className="adm-popover" onToggle={event => { if (event.currentTarget.open) notifications.refresh() }}>
        <summary aria-label="Notifications"><Icon name="alert" size={19} />{Boolean(notifications.data?.count) && <span className="adm-notice-count">{Math.min(notifications.data!.count, 99)}</span>}</summary>
        <div className="adm-popover-content"><h2>Generation notifications</h2><p>Failed requests in the last seven days</p>
          {notifications.loading && <p role="status">Loading…</p>}{notifications.error && <p role="alert">Notifications could not be loaded.</p>}
          {notifications.data?.items.length === 0 && <p>No recent failures.</p>}
          {notifications.data?.items.map(job => <Link key={job.id} to={`/admin/generations/${job.id}`} onClick={event => { event.currentTarget.closest('details')!.open = false }}>
            <strong>{job.title}</strong><small>{job.error?.message ?? 'Generation failed.'}</small></Link>)}</div>
      </details>
      <details className="adm-popover"><summary aria-label="Administrator profile"><span className="adm-avatar" aria-hidden="true">{user?.name.charAt(0).toUpperCase()}</span><span className="adm-profile-name">{user?.name}</span></summary>
        <div className="adm-popover-content"><h2>{user?.name}</h2><p>{user?.email}</p><Link to="/admin/settings" onClick={event => { event.currentTarget.closest('details')!.open = false }}>Settings</Link>
          <Button variant="secondary" onClick={() => void signOut()}>Sign out</Button>{signOutError && <p role="alert">Sign-out could not reach the server.</p>}</div></details></div>
    </header><main className="adm-main" id="admin-main" ref={main} tabIndex={-1}><CapacityAlert /><Outlet /></main></div>
  </div>
}

export default function AdminPortal() {
  return <Routes><Route path="sign-in" element={<SignIn />} /><Route element={<AdminGuard />}><Route element={<Layout />}>
    <Route index element={<OverviewPage />} /><Route path="users" element={<Users />} /><Route path="users/:id" element={<UserProfile />} />
    <Route path="stories" element={<Stories />} /><Route path="stories/:id" element={<StoryProfile />} />
    <Route path="generations" element={<Generations />} /><Route path="generations/:id" element={<GenerationRun />} />
    <Route path="analytics" element={<ContentAnalytics />} /><Route path="system" element={<SystemMonitoring />} />
    <Route path="storage" element={<Storage />} /><Route path="logs" element={<ActivityLogs />} /><Route path="settings" element={<AdminSettings />} />
    <Route path="*" element={<main><h1>Admin page not found</h1><Link to="/admin">Back to overview</Link></main>} />
  </Route></Route></Routes>
}
