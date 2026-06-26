import './StormGauge.css'

const LEVELS = [
  { label: 'Quiet',    color: '#00ff88', min: 0,   max: 30  },
  { label: 'Minor',    color: '#ffd60a', min: 30,  max: 50  },
  { label: 'Moderate', color: '#ff9800', min: 50,  max: 100 },
  { label: 'Intense',  color: '#f44336', min: 100, max: 200 },
  { label: 'Extreme',  color: '#9c27b0', min: 200, max: 600 },
]

function dstToAngle(dst) {
  // Maps Dst 0 → -600 to angle -215deg → +35deg (250deg sweep)
  const clamped = Math.max(0, Math.min(600, -dst))
  return -215 + (clamped / 600) * 250
}

function getColor(dst) {
  const abs = Math.abs(dst)
  if (abs < 30)  return '#00ff88'
  if (abs < 50)  return '#ffd60a'
  if (abs < 100) return '#ff9800'
  if (abs < 200) return '#f44336'
  return '#9c27b0'
}

function getLabel(dst) {
  const abs = Math.abs(dst)
  if (abs < 30)  return 'Quiet'
  if (abs < 50)  return 'Minor Storm'
  if (abs < 100) return 'Moderate Storm'
  if (abs < 200) return 'Intense Storm'
  return 'Extreme Storm'
}

export default function StormGauge({ dst, label = 'PINN-LSTM' }) {
  const angle   = dstToAngle(dst ?? 0)
  const color   = getColor(dst ?? 0)
  const lvlText = getLabel(dst ?? 0)

  // SVG arc parameters
  const cx = 100, cy = 100, r = 78
  const startAngle = -215 * (Math.PI / 180)
  const endAngle   = 35   * (Math.PI / 180)

  const arcX1 = cx + r * Math.cos(startAngle)
  const arcY1 = cy + r * Math.sin(startAngle)
  const arcX2 = cx + r * Math.cos(endAngle)
  const arcY2 = cy + r * Math.sin(endAngle)

  const needleRad = angle * (Math.PI / 180)
  const nx = cx + 65 * Math.cos(needleRad)
  const ny = cy + 65 * Math.sin(needleRad)

  return (
    <div className="gauge-wrap">
      <div className="gauge-label-top">{label}</div>
      <svg viewBox="0 0 200 160" className="gauge-svg">
        <defs>
          <linearGradient id={`arcGrad-${label}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%"   stopColor="#00ff88" />
            <stop offset="30%"  stopColor="#ffd60a" />
            <stop offset="55%"  stopColor="#ff9800" />
            <stop offset="75%"  stopColor="#f44336" />
            <stop offset="100%" stopColor="#9c27b0" />
          </linearGradient>
        </defs>

        {/* Track arc */}
        <path
          d={`M ${arcX1} ${arcY1} A ${r} ${r} 0 1 1 ${arcX2} ${arcY2}`}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="10"
          strokeLinecap="round"
        />

        {/* Colored arc */}
        <path
          d={`M ${arcX1} ${arcY1} A ${r} ${r} 0 1 1 ${arcX2} ${arcY2}`}
          fill="none"
          stroke={`url(#arcGrad-${label})`}
          strokeWidth="10"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Needle */}
        <line
          x1={cx} y1={cy}
          x2={nx} y2={ny}
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 4px ${color})`, transition: 'all 0.8s ease' }}
        />
        <circle cx={cx} cy={cy} r="6" fill={color} style={{ filter: `drop-shadow(0 0 6px ${color})` }} />

        {/* Dst value */}
        <text x={cx} y={cy + 28} textAnchor="middle" fill={color}
          fontSize="18" fontFamily="'Space Mono', monospace" fontWeight="bold"
          style={{ filter: `drop-shadow(0 0 6px ${color})` }}>
          {dst != null ? `${dst} nT` : '--- nT'}
        </text>
      </svg>

      <div className="gauge-level" style={{ color, textShadow: `0 0 10px ${color}` }}>
        {lvlText}
      </div>
    </div>
  )
}
