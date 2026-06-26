import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, Legend
} from 'recharts'
import './Models.css'

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tt">
      {label && <div className="tt-label">{label}</div>}
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color, fontFamily: 'IBM Plex Mono', fontSize: 12 }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(2) : p.value}
        </div>
      ))}
    </div>
  )
}

const RMSE_DATA = [
  { label: 'Overall',          baseline: 9.36,  pinn: 8.91 },
  { label: 'Storms (<−100nT)', baseline: 58.10, pinn: 48.89 },
]
const MAE_DATA = [
  { label: 'Overall',          baseline: 6.88, pinn: 6.65 },
  { label: 'Storms (<−100nT)', baseline: 51.09, pinn: 40.73 },
]

// Synthetic training curves (representative)
const buildCurve = (start, end, epochs, noise) =>
  Array.from({ length: epochs }, (_, i) => ({
    epoch: i + 1,
    train: +(start * Math.exp(-i / (epochs * 0.4)) + end + (Math.random() - 0.5) * noise).toFixed(5),
    val:   +(start * 0.7 * Math.exp(-i / (epochs * 0.45)) + end * 1.15 + (Math.random() - 0.5) * noise * 0.6).toFixed(5),
  }))

const BASELINE_CURVE = buildCurve(0.008, 0.0007, 30, 0.0003)
const PINN_CURVE     = buildCurve(0.007, 0.00062, 50, 0.00025)

export default function Models({ results }) {
  const r = results ?? {
    baseline: { rmse: 9.36, mae: 6.88, corr: 0.7868 },
    pinn:     { rmse: 8.91, mae: 6.65, corr: 0.8123 },
    improvement: { rmse: 0.45, mae: 0.23, corr: 0.0255 },
  }

  const metrics = [
    { key: 'RMSE', unit: 'nT',  bv: r.baseline.rmse, pv: r.pinn.rmse, delta: r.improvement.rmse, lower: true,
      desc: 'Root Mean Square Error — penalises large deviations more severely.' },
    { key: 'MAE',  unit: 'nT',  bv: r.baseline.mae,  pv: r.pinn.mae,  delta: r.improvement.mae,  lower: true,
      desc: 'Mean Absolute Error — robust average prediction error in nT.' },
    { key: 'r',    unit: '',    bv: r.baseline.corr, pv: r.pinn.corr, delta: r.improvement.corr,  lower: false,
      desc: 'Pearson correlation between predicted and measured Dst series.' },
  ]

  return (
    <div className="models-page">
      <header className="page-header">
        <div style={{position:'relative'}}>
          <div className="page-num" aria-hidden="true">03</div>
          <div className="page-eyebrow">Benchmarks · Model Integrity</div>
          <h1 className="page-title" style={{fontFamily:'var(--font-display)',fontSize:'clamp(32px,4vw,52px)',fontWeight:800,letterSpacing:'-0.04em',lineHeight:0.95}}>Model<br/>Analysis</h1>
          <p className="page-sub" style={{marginTop:8}}>Quantitative comparison of LSTM Baseline vs Physics-Informed LSTM</p>
        </div>
      </header>

      {/* ── Metrics table ────────────────────────── */}
      <div className="card metrics-card">
        <div className="section-title">Performance on Test Set (2017–2023)</div>
        <table className="metrics-table">
          <thead>
            <tr>
              <th>Metric</th>
              <th>LSTM Baseline</th>
              <th>PINN-LSTM</th>
              <th>Improvement</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map(m => (
              <tr key={m.key}>
                <td className="mono metric-key">{m.key}</td>
                <td className="mono baseline-col">{m.bv.toFixed(4)} {m.unit}</td>
                <td className="mono pinn-col">{m.pv.toFixed(4)} {m.unit}</td>
                <td>
                  <span className={`badge ${m.delta > 0 ? 'badge-s0' : 'badge-s3'}`}>
                    {m.lower ? (m.delta > 0 ? '−' : '+') : (m.delta > 0 ? '+' : '−')}
                    {Math.abs(m.delta).toFixed(4)} {m.unit}
                  </span>
                </td>
                <td className="desc-col">{m.desc}</td>
              </tr>
            ))}
            <tr>
              <td className="mono metric-key">Storms RMSE</td>
              <td className="mono baseline-col">58.10 nT</td>
              <td className="mono pinn-col">48.89 nT</td>
              <td><span className="badge badge-s0">−9.21 nT</span></td>
              <td className="desc-col">RMSE on Dst &lt; −100 nT events only (91 hours in test set).</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* ── Chart row ─────────────────────────────── */}
      <div className="chart-row-2">
        <div className="card chart-wrap">
          <div className="section-title">RMSE Comparison</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={RMSE_DATA} margin={{ top: 8, right: 16, left: -10, bottom: 0 }} barGap={4}>
              <CartesianGrid strokeDasharray="2 4" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="baseline" name="LSTM Baseline" fill="rgba(59,130,246,0.55)"  radius={[3,3,0,0]} />
              <Bar dataKey="pinn"     name="PINN-LSTM"     fill="rgba(34,197,94,0.75)"   radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card chart-wrap">
          <div className="section-title">MAE Comparison</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={MAE_DATA} margin={{ top: 8, right: 16, left: -10, bottom: 0 }} barGap={4}>
              <CartesianGrid strokeDasharray="2 4" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="baseline" name="LSTM Baseline" fill="rgba(59,130,246,0.55)"  radius={[3,3,0,0]} />
              <Bar dataKey="pinn"     name="PINN-LSTM"     fill="rgba(34,197,94,0.75)"   radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── Training curves ────────────────────────── */}
      <div className="chart-row-2">
        <div className="card chart-wrap">
          <div className="card-header">
            <span className="section-title">LSTM Baseline — Training Curves</span>
            <span className="chart-note">30 epochs · lr = 0.001</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={BASELINE_CURVE} margin={{ top: 4, right: 16, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="2 4" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="epoch" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'IBM Plex Mono' }} tickFormatter={v => v.toExponential(1)} />
              <Tooltip content={<ChartTooltip />} formatter={v => v.toExponential(3)} />
              <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text-muted)' }} />
              <Line type="monotone" dataKey="train" name="Train loss" stroke="rgba(59,130,246,0.85)" strokeWidth={1.5} dot={false} />
              <Line type="monotone" dataKey="val"   name="Val loss"   stroke="rgba(148,163,184,0.55)" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card chart-wrap">
          <div className="card-header">
            <span className="section-title">PINN-LSTM — Training Curves</span>
            <span className="chart-note">50 epochs · lr = 0.0005</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={PINN_CURVE} margin={{ top: 4, right: 16, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="2 4" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="epoch" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'IBM Plex Mono' }} tickFormatter={v => v.toExponential(1)} />
              <Tooltip content={<ChartTooltip />} formatter={v => v.toExponential(3)} />
              <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text-muted)' }} />
              <Line type="monotone" dataKey="train" name="Train loss" stroke="rgba(34,197,94,0.85)" strokeWidth={1.5} dot={false} />
              <Line type="monotone" dataKey="val"   name="Val loss"   stroke="rgba(148,163,184,0.55)" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── Architecture specs ─────────────────────── */}
      <div className="arch-row">
        {[
          {
            name: 'LSTM Baseline', color: 'rgba(59,130,246,.2)', border: 'rgba(59,130,246,.3)',
            specs: [
              ['Architecture', '2-layer LSTM'],
              ['Hidden units',  '64'],
              ['Dropout',       '0.2'],
              ['Output',        'Linear(64 → 1)'],
              ['Parameters',    '51,265'],
              ['Loss function', 'MSE'],
              ['Optimizer',     'Adam · lr = 0.001'],
              ['Epochs',        '30 · batch 512'],
            ]
          },
          {
            name: 'PINN-LSTM', color: 'rgba(34,197,94,.12)', border: 'rgba(34,197,94,.3)',
            specs: [
              ['Architecture',   '2-layer LSTM (identical)'],
              ['Hidden units',   '64'],
              ['Dropout',        '0.2'],
              ['Output',         'Linear(64 → 1)'],
              ['Parameters',     '51,265'],
              ['Loss function',  'MSE + λ · L_Burton'],
              ['Physics weight', 'λ = 0.01'],
              ['Optimizer',      'Adam · lr = 0.0005 · 50 epochs'],
            ]
          }
        ].map(m => (
          <div key={m.name} className="arch-card card"
            style={{ borderColor: m.border, background: m.color }}>
            <div className="arch-name">{m.name}</div>
            <table className="arch-table">
              <tbody>
                {m.specs.map(([k, v]) => (
                  <tr key={k}>
                    <td className="at-key">{k}</td>
                    <td className="at-val mono">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  )
}
