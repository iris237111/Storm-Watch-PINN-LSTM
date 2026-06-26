import { useState, useEffect } from 'react'
import './Navbar.css'

const LINKS = [
  { id: 'hero',    label: 'Overview' },
  { id: 'predict', label: 'Predict' },
  { id: 'metrics', label: 'Models' },
  { id: 'storms',  label: 'Archive' },
]

export default function Navbar({ apiOk }) {
  const [scrolled, setScrolled] = useState(false)
  const [active,   setActive]   = useState('hero')

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 50)
      const sections = LINKS.map(l => document.getElementById(l.id)).filter(Boolean)
      const current = sections.find(s => s.getBoundingClientRect().top <= 120)
      if (current) setActive(current.id)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const scrollTo = id => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <nav className={`navbar ${scrolled ? 'scrolled' : ''}`}>
      <div className="nav-brand" onClick={() => scrollTo('hero')}>
        <span className="brand-icon">🌍</span>
        <span className="brand-text">
          <span className="brand-main">SPACE WEATHER</span>
          <span className="brand-sub">PINN-LSTM MONITOR</span>
        </span>
      </div>

      <div className="nav-links">
        {LINKS.map(l => (
          <button
            key={l.id}
            className={`nav-link ${active === l.id ? 'active' : ''}`}
            onClick={() => scrollTo(l.id)}
          >
            {l.label}
          </button>
        ))}
      </div>

      <div className={`nav-status ${apiOk ? 'online' : 'offline'}`}>
        <span className="status-dot" />
        <span className="status-text">{apiOk ? 'API Online' : 'Demo Mode'}</span>
      </div>
    </nav>
  )
}
