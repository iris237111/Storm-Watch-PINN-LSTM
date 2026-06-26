import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Landing.css'

/* ── SVG Icon components ─────────────────────────────────── */
const IcoSun = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="4"/>
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>
  </svg>
)
const IcoSatellite = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M13 7L9 3M5 7L9 3M7 5L3 9M7 19l4-4M13 17l4 4M17 7l4-4M7 13l-4 4"/>
    <rect x="9" y="9" width="6" height="6" rx="1"/>
  </svg>
)
const IcoSignal = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="14" r="2"/>
    <path d="M8.5 10.5a4.9 4.9 0 0 1 7 0M5 7.5a9 9 0 0 1 14 0M2 4.5a13 13 0 0 1 20 0"/>
    <line x1="12" y1="16" x2="12" y2="20"/>
  </svg>
)
const IcoServer = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="3" width="20" height="7" rx="2"/>
    <rect x="2" y="14" width="20" height="7" rx="2"/>
    <circle cx="6" cy="6.5" r="0.75" fill="currentColor" stroke="none"/>
    <circle cx="6" cy="17.5" r="0.75" fill="currentColor" stroke="none"/>
    <line x1="10" y1="6.5" x2="16" y2="6.5"/>
    <line x1="10" y1="17.5" x2="14" y2="17.5"/>
  </svg>
)
const IcoNeural = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="4"  r="1.5"/>
    <circle cx="5"  cy="12" r="1.5"/>
    <circle cx="19" cy="12" r="1.5"/>
    <circle cx="8"  cy="20" r="1.5"/>
    <circle cx="16" cy="20" r="1.5"/>
    <line x1="12" y1="5.5"  x2="6"  y2="10.5"/>
    <line x1="12" y1="5.5"  x2="18" y2="10.5"/>
    <line x1="6"  y1="13.5" x2="8"  y2="18.5"/>
    <line x1="18" y1="13.5" x2="16" y2="18.5"/>
    <line x1="6"  y1="13.5" x2="16" y2="18.5"/>
    <line x1="18" y1="13.5" x2="8"  y2="18.5"/>
  </svg>
)
const IcoChart = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 17 9 11 13 15 21 7"/>
    <path d="M3 3v18h18"/>
  </svg>
)
const IcoBolt = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
  </svg>
)
const IcoScope = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="7"/>
    <path d="M21 21l-4.35-4.35"/>
    <line x1="8" y1="11" x2="14" y2="11"/>
    <line x1="11" y1="8"  x2="11" y2="14"/>
  </svg>
)
const IcoBarChart = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10"/>
    <line x1="12" y1="20" x2="12" y2="4"/>
    <line x1="6"  y1="20" x2="6"  y2="14"/>
    <line x1="2"  y1="20" x2="22" y2="20"/>
  </svg>
)
const IcoBell = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
    <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
  </svg>
)

/* ── Data ───────────────────────────────────────────────────── */
const STORMS = [
  {
    id: 'carrington',
    title: 'Carrington Event',
    sub: 'September 1–2, 1859',
    dst: '−1,760 nT (est.)',
    category: 'EXTREME',
    col: 'col-8',
    desc: 'Largest geomagnetic storm on record. Telegraph systems worldwide failed, auroras visible at the equator.',
    bg: 'linear-gradient(135deg, #1a0a00 0%, #4a1800 40%, #800000 70%, #1a0808 100%)',
  },
  {
    id: 'gannon',
    title: 'Gannon Storm',
    sub: 'May 10–11, 2024',
    dst: '−412 nT',
    category: 'EXTREME',
    col: 'col-4',
    desc: 'Strongest storm of Solar Cycle 25. Auroras over France and Texas.',
    bg: 'linear-gradient(135deg, #0a0a20 0%, #1a0a40 40%, #300060 70%, #080012 100%)',
  },
  {
    id: 'halloween',
    title: 'Halloween Storms',
    sub: 'Oct 28–Nov 4, 2003',
    dst: '−383 nT',
    category: 'EXTREME',
    col: 'col-4',
    desc: 'Series of X-class solar flares disrupted satellites and power grids across Europe.',
    bg: 'linear-gradient(135deg, #200800 0%, #500a00 40%, #900030 70%, #180008 100%)',
  },
  {
    id: 'quebec',
    title: 'Quebec Blackout',
    sub: 'March 13–14, 1989',
    dst: '−589 nT',
    category: 'EXTREME',
    col: 'col-4',
    desc: '9-hour blackout across Quebec. 6 million people lost power. Transformers burned out.',
    bg: 'linear-gradient(135deg, #00100a 0%, #001a30 40%, #002050 70%, #000810 100%)',
  },
  {
    id: 'bastille',
    title: 'Bastille Day Storm',
    sub: 'July 14–16, 2000',
    dst: '−301 nT',
    category: 'INTENSE',
    col: 'col-6',
    desc: 'Major X5.7 flare on French national day. Satellite anomalies and HF radio blackouts.',
    bg: 'linear-gradient(135deg, #100800 0%, #2a1400 40%, #401800 70%, #100400 100%)',
  },
  {
    id: 'stpatricks',
    title: "St. Patrick's Day",
    sub: 'March 17–18, 2015',
    dst: '−223 nT',
    category: 'INTENSE',
    col: 'col-6',
    desc: "Highest X-class flare flux of Solar Cycle 24. Disrupted HF radio across the Pacific Ocean.",
    bg: 'linear-gradient(135deg, #001020 0%, #002040 40%, #003060 70%, #000810 100%)',
  },
  {
    id: 'sep2005',
    title: 'September X-Flares',
    sub: 'September 7–8, 2005',
    dst: '−131 nT',
    category: 'INTENSE',
    col: 'col-6',
    desc: 'Back-to-back X-class flares with proton event. GPS degradation over polar flight routes.',
    bg: 'linear-gradient(135deg, #180020 0%, #280040 40%, #380050 70%, #080010 100%)',
  },
  {
    id: 'jan1997',
    title: 'January CME Storm',
    sub: 'January 10–11, 1997',
    dst: '−83 nT',
    category: 'MODERATE',
    col: 'col-6',
    desc: 'First storm accurately predicted days in advance using SOHO coronagraph data. A forecasting milestone.',
    bg: 'linear-gradient(135deg, #001008 0%, #002018 40%, #003020 70%, #000808 100%)',
  },
  {
    id: 'aug2018',
    title: 'Quiet-Sun Storm',
    sub: 'August 25–26, 2018',
    dst: '−174 nT',
    category: 'MODERATE',
    col: 'col-6',
    desc: 'Struck during deep solar minimum. Surprised forecasters — no major active region was visible on-disk.',
    bg: 'linear-gradient(135deg, #001520 0%, #002030 40%, #003040 70%, #000510 100%)',
  },
]

const PIPELINE = [
  { num:'01', Icon: IcoSun,       title:'Solar Corona',  desc:'CMEs and solar flares eject magnetized plasma at 400–800 km/s',                      latency: 'Source'     },
  { num:'02', Icon: IcoSatellite, title:'ACE / DSCOVR',  desc:'Satellite at L1 Lagrange point measures Bz, density, speed',                         latency: '~60 min lead'},
  { num:'03', Icon: IcoSignal,    title:'NOAA SWPC',     desc:'rtsw_mag_1m.json · rtsw_wind_1m.json real-time data streams',                         latency: '1-min cadence'},
  { num:'04', Icon: IcoServer,    title:'Flask Proxy',   desc:'CORS-safe backend normalises NOAA feeds for the model',                               latency: '< 500 ms'   },
  { num:'05', Icon: IcoNeural,    title:'PINN-LSTM',     desc:'Physics-Informed LSTM with Burton equation constraint (λ=0.01)',                      latency: 'RMSE 8.91 nT'},
  { num:'06', Icon: IcoChart,     title:'Dst Forecast',  desc:'1-hour ahead geomagnetic index prediction with severity alert',                       latency: 'r = 0.812', last: true },
]

const TIMELINE = [
  { year:'1859', event:'Carrington Event',  dst:'−1,760 nT', desc:'First recorded geomagnetic superstorm. Richard Carrington observes white-light flare directly on the solar disk.', side:'left' },
  { year:'1989', event:'Quebec Blackout',   dst:'−589 nT',   desc:'Hydro-Québec grid collapses in 92 seconds. First modern infrastructure catastrophe from space weather.', side:'right' },
  { year:'2003', event:'Halloween Storms',  dst:'−383 nT',   desc:'NOAA registers two X-class flares within 24 hours. Strongest gamma-ray burst ever measured from the Sun.', side:'left' },
  { year:'2024', event:'Gannon Storm',      dst:'−412 nT',   desc:"Solar Cycle 25 peaks early. Strongest storm in 20 years activates Storm Watch's PINN-LSTM at full alert.", side:'right' },
]

const BAR_HEIGHTS = [60,85,40,95,55,70,88,45,75,92,50,68]

const FEATURES = [
  { title: 'Live Dashboard',  desc: 'Real-time Bz, solar wind speed, density and dynamic pressure from NOAA RTSW feeds.',           Icon: IcoBolt,     color: 'c-cyan',   path: '/dashboard', badge: 'LIVE'    },
  { title: 'Storm Forecast',  desc: 'PINN-LSTM predicts Dst index 1 hour ahead. Submit any solar wind state for an instant prediction.', Icon: IcoScope,    color: 'c-indigo', path: '/forecast',  badge: 'AI'      },
  { title: 'Model Analysis',  desc: 'Side-by-side comparison of PINN-LSTM vs LSTM baseline across 42 years of NASA OMNI data.',     Icon: IcoBarChart,  color: 'c-amber',  path: '/models',    badge: 'SCIENCE' },
  { title: 'Alert Center',    desc: 'Configurable G1–G5 storm alerts. Historical archive of every major geomagnetic event since 1981.', Icon: IcoBell,     color: 'c-red',    path: '/alerts',    badge: 'ALERTS'  },
]

/* ── Arrow SVG ─────────────────────────────────────────────── */
const ArrowRight = () => (
  <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M2 7h10M8 3l4 4-4 4"/>
  </svg>
)

/* ── Component ─────────────────────────────────────────────── */
export default function Landing() {
  const navigate  = useNavigate()
  const [filter, setFilter] = useState('ALL')
  const [live, setLive]     = useState({ bz: null, speed: null, dst: null })
  const specRef = useRef(null)

  /* Live data */
  useEffect(() => {
    const load = async () => {
      try {
        const [sw, dstRes] = await Promise.all([
          fetch('/api/live-solar-wind').then(r => r.json()).catch(() => null),
          fetch('/api/dst-history').then(r => r.json()).catch(() => null),
        ])
        setLive({
          bz:    sw?.bz_gsm  ?? null,
          speed: sw?.proton_speed ?? null,
          dst:   dstRes?.length ? dstRes[dstRes.length - 1]?.dst : null,
        })
      } catch {}
    }
    load()
    const t = setInterval(load, 60000)
    return () => clearInterval(t)
  }, [])

  /* Scroll reveal — re-observe on filter change so newly rendered cards get in-view */
  useEffect(() => {
    const io = new IntersectionObserver(
      entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in-view') }),
      { threshold: 0.08 }
    )
    const id = setTimeout(() => {
      document.querySelectorAll('.anim').forEach(el => io.observe(el))
    }, 30)
    return () => { clearTimeout(id); io.disconnect() }
  }, [filter])

  /* Helpers */
  const bzColor = bz => bz == null ? 'bz-neu' : bz < -10 ? 'bz-neg' : bz < 0 ? 'bz-neg' : bz > 0 ? 'bz-pos' : 'bz-neu'
  const fmt     = v  => v == null ? '—' : v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1)

  const filtered = filter === 'ALL' ? STORMS : STORMS.filter(s => s.category === filter)

  /* Dynamic column: use data col for ALL view, otherwise responsive layout */
  const cardCol = (s, idx, total) => {
    if (filter === 'ALL') return s.col
    if (total === 1) return 'col-12'
    return 'col-6'
  }

  return (
    <div className="landing">
      {/* Grain + Grid */}
      <div className="landing-grain" aria-hidden="true" />
      <div className="landing-grid"  aria-hidden="true" />

      {/* ── Pill nav ─────────────────────────────────────────── */}
      <nav className="ln-nav">
        <span className="ln-brand">SW · MONITOR</span>
        {['Storm Log','Pipeline','Timeline','Models'].map(l => (
          <button key={l} className="ln-link"
            onClick={() => document.getElementById(l.toLowerCase().replace(' ','-'))?.scrollIntoView({behavior:'smooth'})}>
            {l}
          </button>
        ))}
        <a className="ln-enter" href="/dashboard">Enter App →</a>
      </nav>

      {/* ══════════════════════════════════════════════════════
          SECTION 1 — HERO
      ══════════════════════════════════════════════════════ */}
      <section className="hero">
        <div className="hero-bg" aria-hidden="true" />

        {/* Star particles */}
        <div className="hero-stars" aria-hidden="true">
          {Array.from({length:80}).map((_,i) => (
            <div key={i} className="hero-star" style={{
              left:`${Math.random()*100}%`, top:`${Math.random()*100}%`,
              width:`${0.8+Math.random()*1.4}px`, height:`${0.8+Math.random()*1.4}px`,
              '--dur':`${2+Math.random()*4}s`, '--delay':`${Math.random()*4}s`,
              '--min-op':0.05+Math.random()*0.15, '--max-op':0.3+Math.random()*0.5,
            }}/>
          ))}
        </div>

        <div className="hero-content">
          <div className="hero-eyebrow">
            PINN-LSTM · GEOMAGNETIC FORECASTING
            <span className="hero-eyebrow-dot" />
            NOAA SWPC
          </div>

          <div className="hero-headline">STORM</div>
          <div className="hero-headline-2">
            <span className="hero-amp">&</span> SOLAR WIND
          </div>
          <div className="hero-headline-3">WATCH</div>

          <p className="hero-sub">
            Physics-Informed Neural Network predicts geomagnetic<br/>
            storm intensity 1 hour ahead — protecting satellites,<br/>
            power grids and GPS infrastructure worldwide.
          </p>

          <div className="hero-cta">
            <a className="cta-primary" href="/dashboard">
              Enter Mission Control <ArrowRight />
            </a>
            <button className="cta-secondary"
              onClick={() => document.getElementById('storm-log')?.scrollIntoView({behavior:'smooth'})}>
              Explore Storm History
            </button>
          </div>
        </div>

        {/* Floating glass card */}
        <div className="hero-card">
          <div className="hc-shimmer" aria-hidden="true" />
          <div className="hc-label">BZ · IMF</div>
          <div className={`hc-val ${bzColor(live.bz)}`}>{fmt(live.bz)}</div>
          <div className="hc-unit">nT · GSM</div>
          <div className="hc-divider" />
          <div className="hc-row">
            <span className="hc-row-label">SW Speed</span>
            <span className="hc-row-val">{live.speed ? `${Math.round(live.speed)} km/s` : '— km/s'}</span>
          </div>
          <div className="hc-row">
            <span className="hc-row-label">Dst Index</span>
            <span className="hc-row-val">{live.dst != null ? `${live.dst} nT` : '— nT'}</span>
          </div>
          <div className="hc-row">
            <span className="hc-row-label">L1 Source</span>
            <span className="hc-row-val">ACE · DSCOVR</span>
          </div>
        </div>

        {/* Bottom-left status */}
        <div className="hero-status">
          <div className="hs-item">
            <span className="hs-label">Model</span>
            <span className="hs-val">PINN-LSTM v2</span>
          </div>
          <div className="hs-item">
            <span className="hs-label">Training data</span>
            <span className="hs-val">376,920 h</span>
          </div>
          <div className="hs-item">
            <span className="hs-label">RMSE</span>
            <span className="hs-val">8.91 nT</span>
            <div className="hs-bar-wrap"><div className="hs-bar" style={{width:'82%'}}/></div>
          </div>
        </div>

        {/* Scroll hint */}
        <div className="hero-scroll" aria-hidden="true">
          <div className="hero-scroll-line" />
          <span>SCROLL</span>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          SECTION 2 — STORM LOG
      ══════════════════════════════════════════════════════ */}
      <section className="section storm-log" id="storm-log">
        <div className="section-num" aria-hidden="true">02</div>
        <div className="anim">
          <div className="section-eyebrow">Storm Log · Historical Events</div>
          <div className="section-title-large">Notable<br/>Storm Events</div>
        </div>

        <div className="filter-bar anim anim-d1">
          {['ALL','EXTREME','INTENSE','MODERATE'].map(f => (
            <button key={f} className={`filter-btn${filter===f?' active':''}`} onClick={() => setFilter(f)}>{f}</button>
          ))}
        </div>

        <div className="storm-grid">
          {filtered.map((s, i) => (
            <div key={s.id} className={`storm-card ${cardCol(s, i, filtered.length)} anim anim-d${Math.min(i+1,4)}`}>
              <div className="sc-bg" style={{background: s.bg}} />
              <div className="sc-overlay" />
              <div className="sc-pulse">
                <div className="sc-pulse-dot" />
                ARCHIVED
              </div>
              <div className="sc-content">
                <span className={`sc-tag ${s.category.toLowerCase()}`}>{s.category}</span>
                <div className="sc-title">{s.title}</div>
                <div className="sc-sub">{s.sub}</div>
                <div className="sc-dst">
                  <span>Peak Dst:</span>
                  <span className="sc-dst-val">{s.dst}</span>
                  <span style={{marginLeft:'auto',opacity:0.4}}>→</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          SECTION 3 — DATA PIPELINE
      ══════════════════════════════════════════════════════ */}
      <section className="section pipeline-section" id="pipeline">
        <div className="section-num" aria-hidden="true">03</div>
        <div className="anim">
          <div className="section-eyebrow">Data Pipeline · End-to-End</div>
          <div className="section-title-large">From Sun<br/>to Forecast</div>
        </div>

        <div className="pipeline-row anim anim-d1">
          {PIPELINE.map((p) => (
            <div key={p.num} className="pipe-step">
              {!p.last && (
                <div className="pipe-arrow">
                  <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M2 5h6M5 2l3 3-3 3"/>
                  </svg>
                </div>
              )}
              <div className="pipe-num">{p.num}</div>
              <div className="pipe-icon"><p.Icon /></div>
              <div className="pipe-title">{p.title}</div>
              <div className="pipe-desc">{p.desc}</div>
              <span className="pipe-latency">{p.latency}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          SECTION 4 — CHRONOLOGY
      ══════════════════════════════════════════════════════ */}
      <section className="section timeline-section" id="timeline">
        <div className="section-num" aria-hidden="true">04</div>
        <div className="anim">
          <div className="section-eyebrow">Chronology · Key Events</div>
          <div className="section-title-large">Storm<br/>History</div>
        </div>

        <div className="timeline-wrap">
          <div className="timeline-line" aria-hidden="true" />
          {TIMELINE.map((t, i) => (
            <div key={t.year} className={`tl-item anim anim-d${Math.min(i+1,4)}`}>
              {/* Year background watermark */}
              <div className="tl-year-bg" aria-hidden="true">{t.year}</div>

              {t.side === 'left' ? (
                <>
                  <div className="tl-card">
                    <div className="tl-year">{t.year}</div>
                    <div className="tl-event">{t.event}</div>
                    <div className="tl-desc">{t.desc}</div>
                    <span className="tl-dst">{t.dst}</span>
                  </div>
                  <div className="tl-dot-col"><div className="tl-dot" /></div>
                  <div className="tl-spacer" />
                </>
              ) : (
                <>
                  <div className="tl-spacer" />
                  <div className="tl-dot-col"><div className="tl-dot" /></div>
                  <div className="tl-card">
                    <div className="tl-year">{t.year}</div>
                    <div className="tl-event">{t.event}</div>
                    <div className="tl-desc">{t.desc}</div>
                    <span className="tl-dst">{t.dst}</span>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          SECTION 5 — MODEL INTEGRITY
      ══════════════════════════════════════════════════════ */}
      <section className="section specs-section" id="models">
        <div className="section-num" aria-hidden="true">05</div>
        <div className="specs-watermark" aria-hidden="true">VOL.II</div>
        <div className="anim">
          <div className="section-eyebrow">Model Integrity · Benchmarks</div>
          <div className="section-title-large">Performance<br/>Metrics</div>
        </div>

        <div className="specs-grid">
          {/* PINN-LSTM */}
          <div className="spec-row anim anim-d1" ref={specRef}>
            <div className="spec-tier">Tier S</div>
            <div className="spec-model-name">PINN-LSTM</div>
            <div className="spec-model-sub">Physics-Informed · Burton Constraint</div>
            <div className="spec-bars">
              {BAR_HEIGHTS.map((h,i) => (
                <div key={i} className="spec-bar" style={{height:`${h}%`, animationDuration:`${0.8+i*0.08}s`}} />
              ))}
            </div>
            <div className="spec-metrics">
              <div className="spec-metric">
                <span className="sm-label">RMSE</span>
                <div className="sm-bar-wrap"><div className="sm-bar better" style={{width:'83%'}}/></div>
                <span className="sm-val better">8.91 nT</span>
              </div>
              <div className="spec-metric">
                <span className="sm-label">Pearson r</span>
                <div className="sm-bar-wrap"><div className="sm-bar better" style={{width:'81%'}}/></div>
                <span className="sm-val better">0.812</span>
              </div>
              <div className="spec-metric">
                <span className="sm-label">Train set</span>
                <div className="sm-bar-wrap"><div className="sm-bar" style={{width:'75%'}}/></div>
                <span className="sm-val">1981–2011</span>
              </div>
              <div className="spec-metric">
                <span className="sm-label">Horizon</span>
                <div className="sm-bar-wrap"><div className="sm-bar" style={{width:'100%'}}/></div>
                <span className="sm-val">1 hour</span>
              </div>
            </div>
          </div>

          {/* LSTM Baseline */}
          <div className="spec-row anim anim-d2">
            <div className="spec-tier">Tier A</div>
            <div className="spec-model-name">LSTM Baseline</div>
            <div className="spec-model-sub">2-Layer · 64 Hidden Units</div>
            <div className="spec-bars">
              {BAR_HEIGHTS.map((h,i) => (
                <div key={i} className="spec-bar" style={{height:`${h*0.88}%`, background:'rgba(148,163,184,0.3)', animationDuration:`${0.9+i*0.07}s`}} />
              ))}
            </div>
            <div className="spec-metrics">
              <div className="spec-metric">
                <span className="sm-label">RMSE</span>
                <div className="sm-bar-wrap"><div className="sm-bar" style={{width:'79%', background:'rgba(148,163,184,0.5)'}}/></div>
                <span className="sm-val">9.36 nT</span>
              </div>
              <div className="spec-metric">
                <span className="sm-label">Pearson r</span>
                <div className="sm-bar-wrap"><div className="sm-bar" style={{width:'77%', background:'rgba(148,163,184,0.5)'}}/></div>
                <span className="sm-val">0.787</span>
              </div>
              <div className="spec-metric">
                <span className="sm-label">Train set</span>
                <div className="sm-bar-wrap"><div className="sm-bar" style={{width:'75%', background:'rgba(148,163,184,0.5)'}}/></div>
                <span className="sm-val">1981–2011</span>
              </div>
              <div className="spec-metric">
                <span className="sm-label">Horizon</span>
                <div className="sm-bar-wrap"><div className="sm-bar" style={{width:'100%', background:'rgba(148,163,184,0.5)'}}/></div>
                <span className="sm-val">1 hour</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          SECTION 6 — CORE SYSTEMS
      ══════════════════════════════════════════════════════ */}
      <section className="section systems-section" id="systems">
        <div className="section-num" aria-hidden="true">06</div>
        <div className="anim">
          <div className="section-eyebrow">Core Systems · Features</div>
          <div className="section-title-large">Mission<br/>Control</div>
        </div>

        <div className="systems-grid">
          {FEATURES.map((f, i) => (
            <a key={f.title} className={`sys-card ${f.color} anim anim-d${i+1}`} href={f.path}>
              <div className="sys-card-inner">
                <div className={`sys-icon ${f.color}`}><f.Icon /></div>
                <div className="sys-title">{f.title}</div>
                <div className="sys-desc">{f.desc}</div>
                <div className="sys-link">
                  Open module <ArrowRight />
                </div>
              </div>
              <div className="sys-progress"><div className="sys-progress-bar" /></div>
            </a>
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          FOOTER CTA
      ══════════════════════════════════════════════════════ */}
      <div className="footer-cta">
        <div className="footer-cta-bg" aria-hidden="true" />
        <div className="fcta-sup">Ready to Monitor</div>
        <div className="fcta-title">
          Enter<br/>
          <span>&</span> Monitor
        </div>
        <a className="cta-primary" href="/dashboard" style={{display:'inline-flex',margin:'0 auto'}}>
          Launch Mission Control <ArrowRight />
        </a>
      </div>
      <div className="footer-meta">
        <span>© 2024 Storm Watch · PINN-LSTM Geomagnetic Forecasting</span>
        <span>NASA OMNI · 1981–2023 · 376,920 h training</span>
        <span>NOAA SWPC · RTSW · Real-time L1</span>
      </div>
    </div>
  )
}
