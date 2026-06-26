import { useEffect, useRef } from 'react'
import './SolarDiagram.css'

// Earth center, L1, Sun positions (SVG coords)
const EX = 680, EY = 130, ER = 24
const L1X = 400
const SX  = 78,  SY = 130, SR = 52

function MagnetosphereShape({ compFactor = 1 }) {
  // Bow shock nose moves closer to Earth during southward Bz
  const bowNose = 490 - (1 - compFactor) * 35
  const mpNose  = bowNose + 38

  // Magnetopause (inner boundary) — open on nightside (right)
  const mp = [
    `M ${mpNose} ${EY}`,
    `C ${mpNose + 30} ${EY - 72}, ${EX - 60} ${EY - 58}, ${EX} ${EY - 58}`,
    `L 880 ${EY - 72}`,   // tail opens slightly
    `M 880 ${EY + 72}`,
    `L ${EX} ${EY + 58}`,
    `C ${EX - 60} ${EY + 58}, ${mpNose + 30} ${EY + 72}, ${mpNose} ${EY}`,
  ].join(' ')

  // Bow shock (outer boundary) — more blunt
  const bs = [
    `M ${bowNose} ${EY}`,
    `C ${bowNose + 20} ${EY - 108}, ${EX - 70} ${EY - 92}, ${EX} ${EY - 92}`,
    `L 880 ${EY - 110}`,
    `M 880 ${EY + 110}`,
    `L ${EX} ${EY + 92}`,
    `C ${EX - 70} ${EY + 92}, ${bowNose + 20} ${EY + 108}, ${bowNose} ${EY}`,
  ].join(' ')

  // Dipole field lines inside magnetosphere
  const fieldLines = [1.8, 2.7, 4.2].map((scale, i) => {
    const rx = ER * scale * 1.1
    const ry = ER * scale
    return (
      <ellipse
        key={i}
        cx={EX} cy={EY}
        rx={rx} ry={ry}
        fill="none"
        stroke={`rgba(96,165,250,${0.25 - i * 0.06})`}
        strokeWidth="0.8"
        transform={`rotate(-12 ${EX} ${EY})`}
        strokeDasharray="3 2"
      />
    )
  })

  return (
    <g>
      {/* Filled magnetosphere region */}
      <path
        d={`M ${mpNose} ${EY} C ${mpNose+30} ${EY-72}, ${EX-60} ${EY-58}, ${EX} ${EY-58} L 880 ${EY-72} L 880 ${EY+72} L ${EX} ${EY+58} C ${EX-60} ${EY+58}, ${mpNose+30} ${EY+72}, ${mpNose} ${EY} Z`}
        fill="rgba(30,64,175,0.07)"
      />
      {/* Bow shock */}
      <path d={bs} fill="none" stroke="rgba(96,165,250,0.22)" strokeWidth="1.2" strokeDasharray="4 3" />
      {/* Magnetopause */}
      <path d={mp} fill="none" stroke="rgba(96,165,250,0.50)" strokeWidth="1.0" />
      {/* Dipole field lines */}
      {fieldLines}
    </g>
  )
}

function SolarWindParticles({ count = 14 }) {
  const rows = Array.from({ length: count }, (_, i) => ({
    y:     28 + i * 16,
    x0:    145,
    delay: -(i * 0.55),
    dur:   3.8 + (i % 4) * 0.35,
    alpha: 0.35 + (i % 3) * 0.15,
  }))

  return (
    <g>
      {rows.map((r, i) => (
        <circle key={i} cx={r.x0} cy={r.y} r="1.8"
          fill={`rgba(147,197,253,${r.alpha})`}
          className="wind-particle"
          style={{
            animationName: 'windFlow',
            animationDuration: `${r.dur}s`,
            animationDelay: `${r.delay}s`,
            animationIterationCount: 'infinite',
            animationTimingFunction: 'linear',
          }}
        />
      ))}
    </g>
  )
}

export default function SolarDiagram({ bz = 0 }) {
  const compFactor = bz < 0 ? Math.max(0.72, 1 + bz * 0.022) : 1.0

  return (
    <div className="solar-diagram card">
      <div className="diagram-header">
        <span className="section-title">Solar Wind – Magnetosphere System</span>
        <span className="diagram-note">Sun–Earth L1 geometry · Not to scale</span>
      </div>

      <svg
        viewBox="0 0 880 260"
        xmlns="http://www.w3.org/2000/svg"
        className="diagram-svg"
        aria-label="Diagram of solar wind interaction with Earth's magnetosphere"
      >
        <defs>
          {/* Sun */}
          <radialGradient id="sunGrad" cx="40%" cy="40%">
            <stop offset="0%"   stopColor="#fef9c3"/>
            <stop offset="30%"  stopColor="#fbbf24"/>
            <stop offset="80%"  stopColor="#d97706"/>
            <stop offset="100%" stopColor="#92400e"/>
          </radialGradient>
          <radialGradient id="coronaGrad" cx="50%" cy="50%">
            <stop offset="20%" stopColor="rgba(251,191,36,0.18)"/>
            <stop offset="100%" stopColor="rgba(251,191,36,0)"/>
          </radialGradient>
          {/* Earth */}
          <radialGradient id="earthGrad" cx="32%" cy="32%">
            <stop offset="0%"   stopColor="#bae6fd"/>
            <stop offset="25%"  stopColor="#3b82f6"/>
            <stop offset="60%"  stopColor="#1d4ed8"/>
            <stop offset="100%" stopColor="#0f172a"/>
          </radialGradient>
          {/* Earth atmosphere glow */}
          <radialGradient id="atmosGrad" cx="50%" cy="50%">
            <stop offset="70%"  stopColor="rgba(59,130,246,0)"/>
            <stop offset="100%" stopColor="rgba(96,165,250,0.35)"/>
          </radialGradient>
          {/* Sun glow filter */}
          <filter id="sunGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" result="blur"/>
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>

        {/* ── Grid lines (subtle reference) ───────── */}
        {[50, 100, 150, 200].map(y => (
          <line key={y} x1="0" y1={y} x2="880" y2={y}
            stroke="rgba(255,255,255,0.03)" strokeWidth="1"/>
        ))}

        {/* ── Sun corona ──────────────────────────── */}
        <circle cx={SX} cy={SY} r={SR * 2.4} fill="url(#coronaGrad)"/>

        {/* ── Sun flare rays ──────────────────────── */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, i) => {
          const rad = (angle * Math.PI) / 180
          const x1 = SX + Math.cos(rad) * (SR + 4)
          const y1 = SY + Math.sin(rad) * (SR + 4)
          const x2 = SX + Math.cos(rad) * (SR + 14 + (i % 2) * 6)
          const y2 = SY + Math.sin(rad) * (SR + 14 + (i % 2) * 6)
          return <line key={angle} x1={x1} y1={y1} x2={x2} y2={y2}
            stroke="rgba(251,191,36,0.45)" strokeWidth="1.5" strokeLinecap="round"/>
        })}

        {/* ── Sun body ────────────────────────────── */}
        <circle cx={SX} cy={SY} r={SR} fill="url(#sunGrad)" filter="url(#sunGlow)"/>
        {/* Sunspot */}
        <circle cx={SX + 14} cy={SY - 8} r="5" fill="rgba(120,50,0,0.4)"/>
        <circle cx={SX - 8}  cy={SY + 16} r="3.5" fill="rgba(120,50,0,0.3)"/>

        {/* ── Solar wind stream ───────────────────── */}
        {/* Horizontal flow lines */}
        {[55, 85, 115, 145, 175, 205].map((y, i) => (
          <line key={y} x1="145" y1={y} x2={388} y2={y}
            stroke={`rgba(147,197,253,${0.12 + (i % 2) * 0.06})`} strokeWidth="0.8"/>
        ))}
        {/* Animated particles */}
        <SolarWindParticles count={14}/>

        {/* ── Flow arrows ─────────────────────────── */}
        {[70, 130, 190].map(y => (
          <g key={y}>
            <line x1="300" y1={y} x2="374" y2={y}
              stroke="rgba(147,197,253,0.35)" strokeWidth="1"/>
            <polygon
              points={`376,${y} 370,${y-4} 370,${y+4}`}
              fill="rgba(147,197,253,0.45)"
            />
          </g>
        ))}

        {/* ── L1 Satellite ────────────────────────── */}
        <circle cx={L1X} cy={EY} r="4" fill="rgba(148,163,184,0.2)"
          stroke="rgba(148,163,184,0.4)" strokeWidth="1"/>
        {/* Satellite body */}
        <rect x={L1X - 5} y={EY - 4} width="10" height="8" rx="1"
          fill="#94a3b8" opacity="0.9"/>
        {/* Solar panels */}
        <rect x={L1X - 16} y={EY - 2} width="10" height="4" rx="0.5"
          fill="#3b82f6" opacity="0.8"/>
        <rect x={L1X + 6}  y={EY - 2} width="10" height="4" rx="0.5"
          fill="#3b82f6" opacity="0.8"/>
        {/* Antenna */}
        <line x1={L1X} y1={EY - 4} x2={L1X} y2={EY - 10}
          stroke="#94a3b8" strokeWidth="0.8"/>
        <circle cx={L1X} cy={EY - 11} r="1.5" fill="#94a3b8"/>

        {/* ── Magnetosphere ───────────────────────── */}
        <MagnetosphereShape compFactor={compFactor}/>

        {/* ── Earth atmosphere glow ───────────────── */}
        <circle cx={EX} cy={EY} r={ER + 10} fill="url(#atmosGrad)"/>

        {/* ── Earth body ──────────────────────────── */}
        <circle cx={EX} cy={EY} r={ER} fill="url(#earthGrad)"/>
        {/* Continent blobs */}
        <ellipse cx={EX - 5} cy={EY - 6} rx="8" ry="5"
          fill="rgba(34,197,94,0.45)" transform={`rotate(-20 ${EX} ${EY})`}/>
        <ellipse cx={EX + 8} cy={EY + 5} rx="6" ry="4"
          fill="rgba(34,197,94,0.35)" transform={`rotate(10 ${EX} ${EY})`}/>

        {/* ── Labels ──────────────────────────────── */}
        {/* Sun label */}
        <text x={SX} y={SY + SR + 18} textAnchor="middle"
          fill="rgba(251,191,36,0.7)" fontSize="9" fontFamily="IBM Plex Mono" fontWeight="500"
          letterSpacing="0.06em">THE SUN</text>

        {/* Solar wind label */}
        <text x="262" y="22" textAnchor="middle"
          fill="rgba(147,197,253,0.55)" fontSize="8.5" fontFamily="IBM Plex Mono"
          letterSpacing="0.08em">SOLAR WIND</text>
        <text x="262" y="34" textAnchor="middle"
          fill="rgba(147,197,253,0.4)" fontSize="7.5" fontFamily="IBM Plex Mono">
          ~400–800 km/s
        </text>

        {/* L1 label */}
        <text x={L1X} y={EY - 22} textAnchor="middle"
          fill="rgba(148,163,184,0.7)" fontSize="8.5" fontFamily="IBM Plex Mono"
          letterSpacing="0.06em">ACE / WIND</text>
        <text x={L1X} y={EY - 12} textAnchor="middle"
          fill="rgba(148,163,184,0.5)" fontSize="7.5" fontFamily="IBM Plex Mono">
          L1 POINT · 1.5M km
        </text>

        {/* Bow shock label */}
        <text x="510" y="18" textAnchor="middle"
          fill="rgba(96,165,250,0.5)" fontSize="8" fontFamily="IBM Plex Mono"
          letterSpacing="0.05em">BOW SHOCK</text>

        {/* Magnetopause label */}
        <text x="570" y="38" textAnchor="middle"
          fill="rgba(96,165,250,0.65)" fontSize="8" fontFamily="IBM Plex Mono"
          letterSpacing="0.05em">MAGNETOPAUSE</text>

        {/* Magnetotail label */}
        <text x="800" y="15" textAnchor="middle"
          fill="rgba(96,165,250,0.4)" fontSize="8" fontFamily="IBM Plex Mono">MAGNETOTAIL</text>

        {/* Earth label */}
        <text x={EX} y={EY + ER + 18} textAnchor="middle"
          fill="rgba(147,197,253,0.7)" fontSize="9" fontFamily="IBM Plex Mono"
          fontWeight="500" letterSpacing="0.06em">EARTH</text>

        {/* Bz condition indicator */}
        {bz < -5 && (
          <g>
            <rect x="4" y="4" width="145" height="22" rx="3"
              fill="rgba(239,68,68,0.1)" stroke="rgba(239,68,68,0.3)" strokeWidth="0.8"/>
            <text x="12" y="18" fill="rgba(252,165,165,0.9)"
              fontSize="8.5" fontFamily="IBM Plex Mono">
              ⚠ Bz southward — reconnection active
            </text>
          </g>
        )}

        {/* Distance scale */}
        <line x1="620" y1="248" x2="880" y2="248"
          stroke="rgba(148,163,184,0.2)" strokeWidth="0.8"/>
        <line x1="620" y1="244" x2="620" y2="252"
          stroke="rgba(148,163,184,0.2)" strokeWidth="0.8"/>
        <line x1="880" y1="244" x2="880" y2="252"
          stroke="rgba(148,163,184,0.2)" strokeWidth="0.8"/>
        <text x="750" y="258" textAnchor="middle"
          fill="rgba(148,163,184,0.3)" fontSize="7.5" fontFamily="IBM Plex Mono">
          NIGHT SIDE →
        </text>
      </svg>
    </div>
  )
}
