import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, ResponsiveContainer } from 'recharts'
import './StormStats.css'

const STORM_COLORS = ['#00ff88', '#ffd60a', '#ff9800', '#f44336', '#9c27b0']
const STORM_LABELS = ['Quiet\n>-50', 'Minor\n-50→-100', 'Moderate\n-100→-200', 'Intense\n-200→-350', 'Extreme\n<-350']

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  const val = payload[0].value
  return (
    <div style={{ background: 'rgba(0,18,51,0.97)', border: '1px solid rgba(0,212,255,0.3)', borderRadius: 10, padding: '10px 16px' }}>
      <p style={{ color: '#00d4ff', fontFamily: 'Orbitron', fontSize: '0.65rem', marginBottom: 4 }}>{label}</p>
      <p style={{ color: payload[0].fill, fontFamily: 'Space Mono', fontSize: '0.9rem' }}>
        {val.toLocaleString()} hours
      </p>
    </div>
  )
}

export default function StormStats({ stats }) {
  if (!stats) return null

  const data = [
    { name: 'Quiet',    value: stats.calm,     pct: ((stats.calm    / stats.total) * 100).toFixed(1) },
    { name: 'Minor',    value: stats.light,    pct: ((stats.light   / stats.total) * 100).toFixed(2) },
    { name: 'Moderate', value: stats.moderate, pct: ((stats.moderate/ stats.total) * 100).toFixed(2) },
    { name: 'Intense',  value: stats.intense,  pct: ((stats.intense / stats.total) * 100).toFixed(3) },
    { name: 'Extreme',  value: stats.extreme,  pct: ((stats.extreme / stats.total) * 100).toFixed(3) },
  ]

  return (
    <div className="storms-section" id="storms">
      <div className="section-header">
        <span className="section-tag">STORM ARCHIVE</span>
        <h2 className="section-title">42 Years of Geomagnetic Storms</h2>
        <p className="section-sub">
          Distribution of storm intensity levels across 376,920 hours of NASA OMNI data (1981–2023).<br/>
          The extreme rarity of severe storms motivates the physics-guided approach.
        </p>
      </div>

      <div className="storms-layout">
        {/* Chart */}
        <div className="storm-chart glass-card">
          <div className="chart-title">Storm Frequency (log scale)</div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" tick={{ fill: 'rgba(232,244,248,0.6)', fontSize: 11 }} />
              <YAxis scale="log" domain={['auto', 'auto']} tick={{ fill: 'rgba(232,244,248,0.6)', fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" radius={[6,6,0,0]}>
                {data.map((_, i) => <Cell key={i} fill={STORM_COLORS[i]} fillOpacity={0.85} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Level cards */}
        <div className="storm-levels">
          {data.map((d, i) => (
            <div className="level-card glass-card" key={d.name}
              style={{ '--color': STORM_COLORS[i] }}>
              <div className="level-dot" style={{ background: STORM_COLORS[i], boxShadow: `0 0 10px ${STORM_COLORS[i]}` }} />
              <div className="level-info">
                <div className="level-name" style={{ color: STORM_COLORS[i] }}>{d.name}</div>
                <div className="level-count">{d.value.toLocaleString()} hours</div>
              </div>
              <div className="level-pct" style={{ color: STORM_COLORS[i] }}>{d.pct}%</div>
            </div>
          ))}
        </div>
      </div>

      {/* Global stats row */}
      <div className="global-stats glass-card">
        {[
          { val: '376,920', label: 'Total Hours (1981–2023)' },
          { val: `${stats.min_dst} nT`, label: 'Record Low Dst' },
          { val: `${stats.mean_dst} nT`, label: 'Mean Dst' },
          { val: `${((stats.intense + stats.extreme) / stats.total * 100).toFixed(2)}%`, label: 'Intense+ Storm Rate' },
        ].map(s => (
          <div key={s.label} className="gstat">
            <div className="gstat-val">{s.val}</div>
            <div className="gstat-label">{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
