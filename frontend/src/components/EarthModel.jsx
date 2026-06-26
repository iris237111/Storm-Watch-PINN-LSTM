import './EarthModel.css'

const SEVERITY_AURORA = ['#00ff88', '#ffd60a', '#ff9800', '#f44336', '#9c27b0']

export default function EarthModel({ severity = 0 }) {
  const aurora = SEVERITY_AURORA[severity] || '#00ff88'

  return (
    <div className="earth-scene">
      {/* Outer glow pulse */}
      <div className="earth-halo" style={{ '--aurora': aurora }} />

      {/* Aurora rings */}
      <div className="aurora-ring aurora-ring-1" style={{ '--aurora': aurora }} />
      <div className="aurora-ring aurora-ring-2" style={{ '--aurora': aurora }} />

      {/* The globe */}
      <div className="earth-globe">
        <div className="earth-surface" />
        <div className="earth-clouds" />
        <div className="earth-shine" />
        {severity >= 2 && <div className="storm-overlay" style={{ '--aurora': aurora }} />}
      </div>

      {/* Magnetic field lines */}
      <svg className="mag-field" viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
        {[0, 30, 60, -30, -60].map((rot, i) => (
          <ellipse
            key={i}
            cx="150" cy="150"
            rx="115" ry="60"
            fill="none"
            stroke={aurora}
            strokeWidth="0.6"
            strokeOpacity="0.25"
            transform={`rotate(${rot} 150 150)`}
          />
        ))}
      </svg>

      {/* Orbital satellite dot */}
      <div className="satellite-orbit">
        <div className="satellite-dot" />
      </div>
    </div>
  )
}
