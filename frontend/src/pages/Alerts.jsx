import { useState, useEffect, useRef, useCallback } from 'react'
import { api, stormClass } from '../lib/api'
import { fetchLiveSolarWind } from '../lib/noaa'
import './Alerts.css'

/* ── SVG Icons ───────────────────────────────────────────── */
const IcoSatellite = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
    <rect x="9" y="9" width="6" height="6" rx="1"/>
    <path d="M3 3l4 4M21 3l-4 4M3 21l4-4M21 21l-4-4"/>
    <line x1="12" y1="3" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="21"/>
    <line x1="3" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="21" y2="12"/>
  </svg>
)
const IcoBolt = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
    <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
  </svg>
)
const IcoGPS = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
    <circle cx="12" cy="12" r="3"/>
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>
    <path d="M5.64 5.64l2.12 2.12M16.24 16.24l2.12 2.12M5.64 18.36l2.12-2.12M16.24 7.76l2.12-2.12"/>
  </svg>
)
const IcoRadio = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
    <path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0"/>
    <circle cx="12" cy="20" r="1" fill="currentColor" stroke="none"/>
  </svg>
)
const IcoRocket = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
    <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2"/>
    <path d="M12 8L9.5 10.5M12 8l4-4a4 4 0 0 1 4 4l-4 4M12 8L9.5 13.5M15.5 11.5L13 14"/>
    <path d="M8 16l-2 2M9.5 10.5L7 13M15.5 11.5L18 9"/>
  </svg>
)
const IcoCheck = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
)
const IcoWarn = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
    <line x1="12" y1="9" x2="12" y2="13"/><circle cx="12" cy="17" r="0.5" fill="currentColor"/>
  </svg>
)
const IcoArrowUp = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
    <polyline points="18 15 12 9 6 15"/>
  </svg>
)
const IcoX = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
)

const SYSTEMS = [
  { id: 'sat',   label: 'Satellite Operators',  Icon: IcoSatellite, threshold: -50  },
  { id: 'grid',  label: 'Power Grid Control',   Icon: IcoBolt,      threshold: -100 },
  { id: 'gps',   label: 'GPS Navigation',       Icon: IcoGPS,       threshold: -50  },
  { id: 'radio', label: 'HF Radio / Aviation',  Icon: IcoRadio,     threshold: -30  },
  { id: 'iss',   label: 'ISS / Crewed Missions',Icon: IcoRocket,    threshold: -100 },
]

function useAlertSystem(apiOnline) {
  const [history,   setHistory]   = useState([])
  const [current,   setCurrent]   = useState(null)
  const [liveInput, setLiveInput] = useState(null)   // raw NOAA values used as input
  const [dataReady, setDataReady] = useState(false)
  const idRef = useRef(0)

  const runPrediction = useCallback(async () => {
    // 1. Fetch real live solar wind from NOAA via Flask proxy
    const wind = await fetchLiveSolarWind()

    if (!wind || !wind.live) {
      setDataReady(false)
      return
    }

    setLiveInput(wind)
    setDataReady(true)

    const { bz, density, speed, pressure } = wind
    let dst = null
    let modelLabel = 'PINN-LSTM'

    // 2. If Flask ML backend is online, use the real trained model
    if (apiOnline) {
      try {
        const result = await api.predict({ bz, density: density ?? 8, speed: speed ?? 450, pressure: pressure ?? 3 })
        dst        = result.dst_pinn
        modelLabel = 'PINN-LSTM · real inference'
      } catch { /* fall through to physics estimate */ }
    }

    // 3. If no backend, estimate via Burton equation (physics-based, not ML)
    if (dst === null) {
      const tau = 7.7
      const Q   = bz < 0 ? -3.6e-5 * Math.abs(bz) * (speed ?? 450) : 0
      const prevDst = current?.dst ?? -15
      dst = +(prevDst + Q * 3600 - prevDst / tau).toFixed(1)
      modelLabel = 'Burton eq. estimate (no ML backend)'
    }

    const sc  = stormClass(dst)
    const now = new Date()
    const entry = {
      id:       idRef.current++,
      timeStr:  now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      dst,
      bz,
      model:    modelLabel,
      ...sc,
    }

    setCurrent(entry)
    setHistory(prev => [entry, ...prev].slice(0, 48))
  }, [apiOnline, current])

  // Run on mount then every 60s (aligned with NOAA refresh)
  useEffect(() => {
    runPrediction()
    const id = setInterval(runPrediction, 60_000)
    return () => clearInterval(id)
  }, [runPrediction])

  return { current, history, liveInput, dataReady }
}

function AlertBanner({ entry }) {
  if (!entry) return null
  const { dst, label, cls, sev } = entry

  if (sev === 0) return (
    <div className="alert-banner calm">
      <div className="ab-icon"><IcoCheck /></div>
      <div className="ab-body">
        <div className="ab-title">Quiet Conditions</div>
        <div className="ab-sub">Predicted Dst {dst} nT — no storm activity expected in next hour</div>
      </div>
      <div className={`badge ${cls}`}>{label}</div>
    </div>
  )

  if (sev === 1) return (
    <div className="alert-banner minor">
      <div className="ab-icon"><IcoWarn /></div>
      <div className="ab-body">
        <div className="ab-title">Minor Storm Watch — T+1h</div>
        <div className="ab-sub">Predicted Dst {dst} nT — monitor conditions, HF disruption possible</div>
      </div>
      <div className={`badge ${cls}`}>{label}</div>
    </div>
  )

  if (sev === 2) return (
    <div className="alert-banner moderate">
      <div className="ab-icon"><IcoArrowUp /></div>
      <div className="ab-body">
        <div className="ab-title">Moderate Storm Alert — T+1h</div>
        <div className="ab-sub">Predicted Dst {dst} nT — satellite operators notified, GPS degradation likely</div>
      </div>
      <div className={`badge ${cls}`}>{label}</div>
    </div>
  )

  return (
    <div className="alert-banner severe">
      <div className="ab-icon"><IcoX /></div>
      <div className="ab-body">
        <div className="ab-title">{sev === 4 ? 'EXTREME' : 'INTENSE'} Storm Alert — T+1h</div>
        <div className="ab-sub">Predicted Dst {dst} nT — all systems on alert, protect satellites immediately</div>
      </div>
      <div className={`badge ${cls}`}>{label}</div>
    </div>
  )
}

function SystemStatus({ systems, dst, emailConfig, setEmailConfig, sentLog, smtpOk, onSendTest, liveInput }) {
  const [editing, setEditing] = useState(null) // sys_id being edited
  const [draft, setDraft]     = useState('')
  const [sending, setSending] = useState(null)

  const save = (id) => {
    setEmailConfig(prev => ({ ...prev, [id]: draft.trim() }))
    setEditing(null)
  }

  const handleTest = async (s) => {
    const email = emailConfig[s.id]
    if (!email) return
    setSending(s.id)
    await onSendTest(s, email)
    setSending(null)
  }

  return (
    <div className="card sys-card">
      <div className="card-header">
        <span className="section-title">Alert Recipients</span>
        <div style={{display:'flex',alignItems:'center',gap:10}}>
          {smtpOk === false && (
            <span className="mono" style={{fontSize:10,color:'var(--s1)'}}>
              Set SMTP_USER + SMTP_PASS in backend to enable emails
            </span>
          )}
          <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Auto-triggered when threshold exceeded
          </span>
        </div>
      </div>
      <div className="sys-list">
        {systems.map(s => {
          const active   = dst <= s.threshold
          const inWatch  = dst <= s.threshold * 0.7
          const email    = emailConfig[s.id] || ''
          const lastSent = sentLog[s.id]
          const isEditing = editing === s.id
          return (
            <div key={s.id}>
              <div className={`sys-row ${active ? 'sys-active' : ''}`}>
                <span className="sys-icon"><s.Icon /></span>
                <div className="sys-info">
                  <span className="sys-label">{s.label}</span>
                  <span className="sys-thresh mono">Threshold: Dst ≤ {s.threshold} nT</span>
                </div>

                {/* Email config */}
                <div className="sys-email-col">
                  {isEditing ? (
                    <div className="sys-email-edit">
                      <input
                        className="sys-email-input"
                        type="email"
                        placeholder="recipient@org.com"
                        value={draft}
                        onChange={e => setDraft(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') save(s.id); if (e.key === 'Escape') setEditing(null) }}
                        autoFocus
                      />
                      <button className="sys-email-save" onClick={() => save(s.id)}>Save</button>
                      <button className="sys-email-cancel" onClick={() => setEditing(null)}>✕</button>
                    </div>
                  ) : email ? (
                    <div className="sys-email-set">
                      <span className="sys-email-addr mono">{email}</span>
                      <button className="sys-email-edit-btn" onClick={() => { setDraft(email); setEditing(s.id) }}>Edit</button>
                      <button
                        className="sys-email-test"
                        onClick={() => handleTest(s)}
                        disabled={!smtpOk || sending === s.id}
                        title={!smtpOk ? 'Configure SMTP_USER and SMTP_PASS in backend' : 'Send test alert'}
                      >
                        {sending === s.id ? '…' : 'Test'}
                      </button>
                    </div>
                  ) : (
                    <button className="sys-email-add" onClick={() => { setDraft(''); setEditing(s.id) }}>
                      + Add email
                    </button>
                  )}
                  {lastSent && (
                    <span className="sys-last-sent mono">
                      Last sent {lastSent}
                    </span>
                  )}
                </div>

                <span className={`sys-badge ${active ? 'sys-alerted' : inWatch ? 'sys-watch' : 'sys-ok'}`}>
                  {active ? 'ALERTED' : inWatch ? 'WATCH' : 'NOMINAL'}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ── Email alert helpers ─────────────────────────────────── */
const LS_EMAIL_KEY = 'sw_email_config'
const LS_SENT_KEY  = 'sw_sent_log'
const COOLDOWN_MS  = 30 * 60 * 1000 // 30 min between alerts per system

function loadLS(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}

async function callSendAlert({ sys_id, sys_label, email, dst, label, sev, bz, speed }) {
  try {
    const res = await fetch('/api/send-alert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sys_id, sys_label, email, dst, label, sev, bz, speed }),
    })
    return await res.json()
  } catch {
    return { error: 'Network error' }
  }
}

export default function Alerts({ apiOnline }) {
  const { current, history, liveInput, dataReady } = useAlertSystem(apiOnline)
  const dst = current?.dst ?? 0

  /* Email config — persisted in localStorage */
  const [emailConfig, setEmailConfig] = useState(() => loadLS(LS_EMAIL_KEY, {}))
  const [sentLog,     setSentLog]     = useState(() => loadLS(LS_SENT_KEY,  {}))
  const [smtpOk,      setSmtpOk]      = useState(null)
  const [alertMsg,    setAlertMsg]    = useState(null)
  const lastAutoRef = useRef({}) // per-system last auto-send timestamp

  /* Persist email config */
  useEffect(() => {
    localStorage.setItem(LS_EMAIL_KEY, JSON.stringify(emailConfig))
  }, [emailConfig])

  /* Check SMTP status */
  useEffect(() => {
    if (!apiOnline) return
    fetch('/api/smtp-status').then(r => r.json()).then(d => setSmtpOk(d.configured)).catch(() => setSmtpOk(false))
  }, [apiOnline])

  /* Auto-trigger email when prediction crosses threshold */
  useEffect(() => {
    if (!current || !smtpOk) return
    const now = Date.now()
    SYSTEMS.forEach(s => {
      if (current.dst > s.threshold) return          // threshold not crossed
      const email = emailConfig[s.id]
      if (!email) return                             // no email configured
      const last = lastAutoRef.current[s.id] ?? 0
      if (now - last < COOLDOWN_MS) return           // cooldown active
      lastAutoRef.current[s.id] = now
      callSendAlert({
        sys_id: s.id, sys_label: s.label, email,
        dst: current.dst, label: current.label, sev: current.sev,
        bz: current.bz, speed: liveInput?.speed ?? '—',
      }).then(res => {
        if (res.ok) {
          const timeStr = new Date().toLocaleTimeString()
          setSentLog(prev => {
            const next = { ...prev, [s.id]: timeStr }
            localStorage.setItem(LS_SENT_KEY, JSON.stringify(next))
            return next
          })
          setAlertMsg(`Email sent to ${email} (${s.label})`)
          setTimeout(() => setAlertMsg(null), 6000)
        }
      })
    })
  }, [current?.dst, smtpOk]) // eslint-disable-line

  /* Manual test send */
  const handleSendTest = async (s, email) => {
    const res = await callSendAlert({
      sys_id: s.id, sys_label: s.label, email,
      dst: current?.dst ?? 0, label: current?.label ?? 'Test', sev: current?.sev ?? 0,
      bz: liveInput?.bz ?? '—', speed: liveInput?.speed ?? '—',
    })
    if (res.ok) {
      const timeStr = new Date().toLocaleTimeString()
      setSentLog(prev => { const n = {...prev,[s.id]:timeStr}; localStorage.setItem(LS_SENT_KEY,JSON.stringify(n)); return n })
      setAlertMsg(`Test email sent to ${email}`)
    } else {
      setAlertMsg(`Error: ${res.error || res.hint || 'Send failed'}`)
    }
    setTimeout(() => setAlertMsg(null), 7000)
  }

  if (!dataReady && !current) return (
    <div className="alerts-page">
      <header className="page-header">
        <div>
          <div className="page-eyebrow">Alert Center · T+1 Hour</div>
          <h1 className="page-title" style={{fontFamily:'var(--font-display)',fontSize:'clamp(32px,4vw,52px)',fontWeight:800,letterSpacing:'-0.04em',lineHeight:0.95}}>Storm<br/>Alerts</h1>
          <p className="page-sub" style={{marginTop:8}}>T+1 hour geomagnetic storm forecast · PINN-LSTM real-time predictions</p>
        </div>
      </header>
      <div className="offline-banner">
        <span style={{ fontSize: 18, flexShrink: 0 }}>⚠</span>
        <strong>No live data</strong> — predictions unavailable.
      </div>
    </div>
  )

  return (
    <div className="alerts-page">
      <header className="page-header">
        <div>
          <div className="page-eyebrow">Alert Center · T+1 Hour</div>
          <h1 className="page-title" style={{fontFamily:'var(--font-display)',fontSize:'clamp(32px,4vw,52px)',fontWeight:800,letterSpacing:'-0.04em',lineHeight:0.95}}>Storm<br/>Alerts</h1>
          <p className="page-sub" style={{marginTop:8}}>T+1 hour geomagnetic storm forecast · PINN-LSTM real-time predictions</p>
        </div>
        <div className="header-status">
          <span className="status-dot dot-live"/>
          <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {apiOnline
              ? 'PINN-LSTM inference · live NOAA input'
              : 'Burton equation estimate · live NOAA input · start Flask for ML predictions'}
          </span>
        </div>
      </header>

      {/* Live input strip */}
      {liveInput && (
        <div className="live-input-strip">
          <span className="lis-label">Live input (NOAA SWPC):</span>
          <span className="lis-val">Bz <strong style={{ color: liveInput.bz < 0 ? '#ef4444' : '#22c55e' }}>{liveInput.bz} nT</strong></span>
          <span className="lis-val">Speed <strong>{liveInput.speed} km/s</strong></span>
          <span className="lis-val">Density <strong>{liveInput.density} n/cm³</strong></span>
          <span className="lis-val">Pressure <strong>{liveInput.pressure} nPa</strong></span>
          <span className="lis-src mono">{liveInput.source} · {liveInput.timestamp?.slice(0,16)}</span>
        </div>
      )}

      {!apiOnline && (
        <div className="api-note">
          ML backend offline — using Burton equation estimate. Start <code>python app.py</code> for PINN-LSTM inference.
        </div>
      )}

      {/* Main alert banner */}
      <AlertBanner entry={current} />

      <div className="alerts-grid">

        {/* Current Prediction Card */}
        <div className="card pred-card">
          <div className="card-header">
            <span className="section-title">Current Forecast</span>
            <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Updates every 60 s · synced to NOAA
            </span>
          </div>
          {current && (
            <div className="pred-body">
              <div className="pred-main">
                <span className="pred-value">{current.dst}</span>
                <span className="pred-unit">nT</span>
              </div>
              <div className={`badge ${current.cls}`} style={{ fontSize: 13, padding: '4px 12px' }}>
                {current.label}
              </div>
              <div className="pred-meta">
                <div className="pm-row">
                  <span className="pm-label">Prediction horizon</span>
                  <span className="pm-val mono">T + 1 hour</span>
                </div>
                <div className="pm-row">
                  <span className="pm-label">Model used</span>
                  <span className="pm-val mono">{current.model}</span>
                </div>
                <div className="pm-row">
                  <span className="pm-label">Input Bz (live)</span>
                  <span className="pm-val mono" style={{ color: current.bz < 0 ? '#ef4444' : '#22c55e' }}>
                    {current.bz} nT
                  </span>
                </div>
                <div className="pm-row">
                  <span className="pm-label">Last computed</span>
                  <span className="pm-val mono">{current.timeStr}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Severity Scale */}
        <div className="card sev-card">
          <div className="section-title" style={{ marginBottom: 14 }}>Storm Scale (NOAA Kp / Dst)</div>
          {[
            { cls: 'badge-s0', label: 'Quiet',    range: 'Dst > −30 nT',       desc: 'No action required' },
            { cls: 'badge-s1', label: 'Minor',    range: '−50 to −30 nT',      desc: 'HF radio monitor' },
            { cls: 'badge-s2', label: 'Moderate', range: '−100 to −50 nT',     desc: 'Satellite ops alert' },
            { cls: 'badge-s3', label: 'Intense',  range: '−200 to −100 nT',    desc: 'Power grid precautions' },
            { cls: 'badge-s4', label: 'Extreme',  range: 'Dst < −200 nT',      desc: 'Full system protection' },
          ].map(s => (
            <div key={s.label} className={`sev-row ${current?.cls === s.cls ? 'sev-active' : ''}`}>
              <span className={`badge ${s.cls}`}>{s.label}</span>
              <span className="sev-range mono">{s.range}</span>
              <span className="sev-desc">{s.desc}</span>
            </div>
          ))}
        </div>

      </div>

      {/* Email sent toast */}
      {alertMsg && (
        <div className="alert-toast">
          <IcoCheck /><span>{alertMsg}</span>
        </div>
      )}

      {/* System alert status */}
      <SystemStatus
        systems={SYSTEMS}
        dst={dst}
        emailConfig={emailConfig}
        setEmailConfig={setEmailConfig}
        sentLog={sentLog}
        smtpOk={smtpOk}
        onSendTest={handleSendTest}
        liveInput={liveInput}
      />

      {/* Prediction history */}
      <div className="card hist-card">
        <div className="card-header">
          <span className="section-title">Prediction Log</span>
          <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Last {history.length} forecasts (T+1h each)
          </span>
        </div>
        <div className="hist-table-wrap">
          <table className="hist-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Predicted Dst</th>
                <th>Input Bz</th>
                <th>Classification</th>
                <th>Alert sent</th>
              </tr>
            </thead>
            <tbody>
              {history.map(h => (
                <tr key={h.id} className={h.sev >= 2 ? 'hist-alert' : ''}>
                  <td className="mono">{h.timeStr}</td>
                  <td className="mono" style={{ color: h.sev >= 2 ? '#ef4444' : h.sev === 1 ? '#eab308' : '#22c55e' }}>
                    {h.dst} nT
                  </td>
                  <td className="mono" style={{ color: h.bz < 0 ? '#ef4444' : 'var(--text-secondary)' }}>
                    {h.bz} nT
                  </td>
                  <td><span className={`badge ${h.cls}`}>{h.label}</span></td>
                  <td className="mono" style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                    {h.sev >= 2
                      ? SYSTEMS.filter(s => h.dst <= s.threshold).map(s => emailConfig[s.id] ? '✓ email' : s.label.split(' ')[0]).join(', ')
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* How it works */}
      <div className="card how-card">
        <div className="section-title" style={{ marginBottom: 12 }}>How predictions work</div>
        <div className="how-grid">
          <div className="how-step">
            <span className="how-num mono">01</span>
            <div>
              <div className="how-title">Input Collection</div>
              <div className="how-desc">Real-time Bz, density, speed, pressure from ACE/WIND at L1 (1.5M km upstream). Data arrives ~30–60 min before reaching Earth.</div>
            </div>
          </div>
          <div className="how-step">
            <span className="how-num mono">02</span>
            <div>
              <div className="how-title">PINN-LSTM Inference</div>
              <div className="how-desc">24-hour sequence fed into the trained model. The physics constraint (Burton equation) guides prediction accuracy, especially for intense storms (−9.2 nT improvement).</div>
            </div>
          </div>
          <div className="how-step">
            <span className="how-num mono">03</span>
            <div>
              <div className="how-title">Dst Forecast T+1h</div>
              <div className="how-desc">Model outputs predicted Dst for the next hour. RMSE = 8.91 nT, r = 0.81. Alerts trigger automatically when thresholds are exceeded.</div>
            </div>
          </div>
          <div className="how-step">
            <span className="how-num mono">04</span>
            <div>
              <div className="how-title">Alert Distribution</div>
              <div className="how-desc">Downstream systems (satellites, power grids, aviation) receive tiered alerts with ~30–60 min lead time to take protective action.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
