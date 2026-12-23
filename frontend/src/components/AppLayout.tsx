import { motion } from 'framer-motion'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import '../styles/app.css'
import { Icon, type IconName } from './Icon'
import { Logo } from './Logo'

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/dashboard', label: 'Dashboard', icon: 'home' },
  { to: '/stories', label: 'My Stories', icon: 'book' },
  { to: '/progress', label: 'Progress', icon: 'quiz' },
  { to: '/history', label: 'History', icon: 'clock' },
  { to: '/stories/new', label: 'Create Story', icon: 'plus' },
]

export default function AppLayout() {
  const { user, logout } = useAuth()
  const navigation = user?.role === 'admin' ? [...NAV, { to: '/admin', label: 'Administration', icon: 'layers' }] : NAV
  const navigate = useNavigate()
  const toast = useToast()
  const { pathname } = useLocation()

  const onLogout = async () => {
    try {
      await logout()
      toast.success('You have been signed out.')
      navigate('/login', { replace: true })
    } catch {
      toast.error("We couldn't sign you out. Please try again.")
    }
  }

  const initial = user?.name.trim().charAt(0).toUpperCase() ?? '?'

  return (
    <div className="shell">
      <a href="#main" className="skip-link">Skip to content</a>

      <aside className="sidebar" aria-label="Sidebar">
        <Logo to="/dashboard" height={46} />
        <nav aria-label="Main">
          <p className="workspace-label">My workspace</p>
          <ul className="side-nav">
            {navigation.map((n) => (
              <li key={n.to}>
                <NavLink to={n.to} end className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
                  <Icon name={n.icon} size={18} />
                  <span>{n.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="side-account">
          <div className="side-account-info">
            <span className="avatar" aria-hidden="true">{initial}</span>
            <div className="side-account-text">
              <strong>{user?.name}</strong>
              <span>{user?.email}</span>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-full" onClick={onLogout}>
            <Icon name="logout" size={16} /> Sign out
          </button>
        </div>
      </aside>

      <header className="topbar">
        <Logo to="/dashboard" height={40} />
        <div className="topbar-actions">
          {user?.role === 'admin' && <NavLink to="/admin" className="icon-btn-solid" aria-label="Administration" title="Administration">
            <Icon name="layers" size={18} />
          </NavLink>}
          <button type="button" className="icon-btn-solid" onClick={onLogout} aria-label="Sign out">
            <Icon name="logout" size={18} />
          </button>
        </div>
      </header>

      <main id="main" className="shell-main" tabIndex={-1}>
        <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
          <Outlet />
        </motion.div>
      </main>

      <nav className="bottom-nav" aria-label="Main mobile">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end className={({ isActive }) => `bottom-link ${isActive ? 'active' : ''}`}>
            <Icon name={n.icon} size={20} />
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
