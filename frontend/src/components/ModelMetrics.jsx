import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import './ModelMetrics.css'

const METRIC_CARDS = [
  { key: 'rmse', label: 'RMSE', unit: 'nT', desc: 'Root Mean Square Error — lower is better', invert: true },
  { key: 'mae',  label: 'MAE',  unit: 'nT', desc: 'Mean Absolute Error — lower is better',   invert: true },
  { key: 'corr', label: 'R',    unit: '',   desc: 'Pearson correlation — higher is better',   invert: false },
]

const STORM_DATA = [
  { name: 'Overall', baseline: 9.36,  pinn: 8.91 },
  { name: 'Storms\n(Dst<-100)', baseline: 58.10, pinn: 48.89 },
]

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'rgba(0,18,51,0.95)', border: '1px solid rgba(0,212,255,0.3)', borderRadius: 10, padding: '10px 16px' }}>
      <p style={{ color: '#00d4ff', fontFamily: 'Orbitron', fontSize: '0.7rem', marginBottom: 6 }}>{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color, fontFamily: 'Space Mono', fontSize: '0.82rem' }}>
          {p.name}: {p.value} nT
        </p>
      ))}
    </div>
  )
}

export default function ModelMetrics({ results }) {
  if (!results) {
    return (
      <div className="metrics-section" id="metrics">
        <div className="section-header">
          <span className="section-tag">MODEL PERFORMANCE</span>
          <h2 className="section-title">LSTM vs PINN-LSTM</h2>
        </div>
        <div className="metrics-loading glass-card">
          <div className="loading-orbit" />
          <p>Loading model metrics…</p>
        </div>
      </div>
    )
  }

  const { baseline, pinn, improvement, storm_performance } = results

  const stormRmse = [
    { name: 'Overall RMSE', baseline: baseline.rmse, pinn: pinn.rmse },
    { name: 'Storm RMSE',   baseline: storm_performance.rmse_baseline, pinn: storm_performance.rmse_pinn },
    { name: 'Storm MAE',    baseline: storm_performance.mae_baseline,  pinn: storm_performance.mae_pinn  },
  ]

  return (
    <div className="metrics-section" id="metrics">
      <div className="section-header">
        <span className="section-tag">MODEL PERFORMANCE</span>
        <h2 className="section-title">LSTM Baseline vs PINN-LSTM</h2>
        <p className="section-sub">
          Physics-Informed Neural Networks encode the Burton equation directly into the loss function,
          improving accuracy especially on rare extreme events.
        </p>
      </div>

      {/* ── Top metric cards ── */}
      <div className="metric-cards-row">
        {METRIC_CARDS.map(m => {
          const bVal  = m.key === 'corr' ? baseline.corr  : baseline[m.key]
          const pVal  = m.key === 'corr' ? pinn.corr      : pinn[m.key]
          const diff  = m.key === 'corr' ? improvement.corr : improvement[m.key]
          const better = m.invert ? diff > 0 : diff > 0

          return (
            <div key={m.key} className="metric-card glass-card">
              <div className="mc-header">
                <span className="mc-label">{m.label}</span>
                <span className={`mc-badge ${better ? 'better' : ''}`}>
                  {better ? '▲' : '▼'} {Math.abs(diff).toFixed(m.key === 'corr' ? 4 : 2)}{m.unit}
                </span>
              </div>
              <div className="mc-desc">{m.desc}</div>
              <div className="mc-values">
                <div className="mc-model">
                  <span className="mc-model-name">Baseline</span>
                  <span className="mc-model-val baseline">{bVal}{m.unit}</span>
                </div>
                <div className="mc-arrow">→</div>
                <div className="mc-model">
                  <span className="mc-model-name">PINN</span>
                  <span className="mc-model-val pinn">{pVal}{m.unit}</span>
                </div>
              </div>
              {/* Progress bar */}
              <div className="mc-bar-track">
                <div className="mc-bar-fill baseline-bar"
                  style={{ width: `${m.invert ? (1 - bVal / (bVal + 10)) * 100 : bVal * 100}%` }} />
                <div className="mc-bar-fill pinn-bar"
                  style={{ width: `${m.invert ? (1 - pVal / (bVal + 10)) * 100 : pVal * 100}%` }} />
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Chart row ── */}
      <div className="chart-row">
        <div className="chart-card glass-card">
          <div className="chart-title">Error Comparison (nT RMSE)</div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={stormRmse} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="name" tick={{ fill: 'rgba(232,244,248,0.6)', fontSize: 11 }} />
              <YAxis tick={{ fill: 'rgba(232,244,248,0.6)', fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ color: 'rgba(232,244,248,0.7)', fontSize: 12 }} />
              <Bar dataKey="baseline" name="LSTM Baseline" fill="#00d4ff" fillOpacity={0.7} radius={[4,4,0,0]} />
              <Bar dataKey="pinn"     name="PINN-LSTM"     fill="#7c4dff" fillOpacity={0.85} radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="pinn-explainer glass-card">
          <div className="chart-title">Why PINN Works Better</div>
          <div className="explain-items">
            {[
              { icon: '🧲', title: 'Burton Equation', body: 'Physical constraint: dDst/dt = Q(Bz) − Dst/τ encoded in the loss function' },
              { icon: '⚡', title: 'Storm Physics', body: 'Southward Bz injects energy; τ=7.7h natural recovery encoded as prior' },
              { icon: '📉', title: '+9.2 nT on Storms', body: 'RMSE improvement on intense events (Dst < −100 nT) where data is scarce' },
              { icon: '🔬', title: '42 Years of Data', body: '376,920 hours from NASA OMNI (1981–2023), trained on 1981–2011' },
            ].map(item => (
              <div className="explain-item" key={item.title}>
                <span className="explain-icon">{item.icon}</span>
                <div>
                  <div className="explain-title">{item.title}</div>
                  <div className="explain-body">{item.body}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Training info strip ── */}
      <div className="train-strip">
        {[
          { label: 'Training Period',    val: '1981 → 2011' },
          { label: 'Validation',         val: '2011 → 2017' },
          { label: 'Test Period',        val: '2017 → 2023' },
          { label: 'Sequence Length',    val: '24 hours' },
          { label: 'Hidden Units',       val: '64 × 2 layers' },
          { label: 'Parameters',         val: '51,265' },
          { label: 'Physics Weight λ',   val: '0.01' },
          { label: 'Recovery Time τ',    val: '7.7 hours' },
        ].map(s => (
          <div className="strip-item" key={s.label}>
            <div className="strip-val">{s.val}</div>
            <div className="strip-label">{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
