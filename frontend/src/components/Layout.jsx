import { NavLink, useNavigate } from 'react-router-dom'
import './Layout.css'

const NAV = [
  { to: '/dashboard', label: 'Dashboard',     exact: true },
  { to: '/forecast',  label: 'Forecast'                   },
  { to: '/models',    label: 'Models'                     },
  { to: '/archive',   label: 'Archive'                    },
  { to: '/alerts',    label: 'Alerts'                     },
]

export default function Layout({ children, apiStatus }) {
  const navigate = useNavigate()

  return (
    <div className="layout">

      {/* ── Pill nav — matches landing page style ────────── */}
      <nav className="app-nav">
        {/* Home button */}
        <button className="app-nav-home" onClick={() => navigate('/')} title="Back to Home">
          <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2 7h10M2 7l4-4M2 7l4 4"/>
          </svg>
          <span>SW</span>
        </button>

        <div className="app-nav-divider" />

        {/* Page links */}
        {NAV.map(n => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.exact}
            className={({ isActive }) => `app-nav-link${isActive ? ' active' : ''}`}
          >
            {n.label}
          </NavLink>
        ))}

        <div className="app-nav-divider" />

        {/* Live status */}
        <div className={`app-nav-status ${apiStatus ? 'online' : 'demo'}`}>
          <span className="app-nav-dot" />
          <span>{apiStatus ? 'Live' : 'Demo'}</span>
        </div>
      </nav>

      {/* ── Main content ─────────────────────────────────── */}
      <main className="main-content">
        {children}
      </main>

    </div>
  )
}
