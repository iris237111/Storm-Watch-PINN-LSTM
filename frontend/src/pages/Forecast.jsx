import { useState } from 'react'
import { api, stormClass, FALLBACK } from '../lib/api'
import './Forecast.css'

const FIELDS = [
  { key: 'bz',       label: 'Bz (GSM)',        unit: 'nT',    min: -60, max: 42,   step: 0.1,  default: -10,
    note: 'Southward (negative) Bz drives geomagnetic storms via dayside magnetic reconnection.' },
  { key: 'density',  label: 'Proton Density',   unit: 'n/cm³', min: 0.1, max: 100,  step: 0.1,  default: 8,
    note: 'Solar wind particle density. Elevated values increase dynamic pressure on the magnetosphere.' },
  { key: 'speed',    label: 'SW Plasma Speed',  unit: 'km/s',  min: 200, max: 1200, step: 1,    default: 450,
    note: 'Bulk velocity of the solar wind plasma. CME-driven speeds can exceed 1000 km/s.' },
  { key: 'pressure', label: 'Flow Pressure',    unit: 'nPa',   min: 0.01,max: 72,   step: 0.01, default: 3.5,
    note: 'Dynamic ram pressure: P = ½ρv². Compresses the magnetopause during storm onset.' },
]

export default function Forecast({ apiOnline }) {
  const initVals = Object.fromEntries(FIELDS.map(f => [f.key, String(f.default)]))
  const [vals,    setVals]    = useState(initVals)
  const [result,  setResult]  = useState(null)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState(null)

  const update = (k, v) => setVals(p => ({ ...p, [k]: v }))

  const submit = async e => {
    e.preventDefault()
    setLoading(true); setError(null)
    try {
      const res = await api.predict({
        bz:       parseFloat(vals.bz),
        density:  parseFloat(vals.density),
        speed:    parseFloat(vals.speed),
        pressure: parseFloat(vals.pressure),
      })
      setResult(res)
    } catch {
      setError('Backend offline — start the Flask server to enable live predictions.')
    } finally {
      setLoading(false)
    }
  }

  const scB = result ? stormClass(result.dst_baseline) : null
  const scP = result ? stormClass(result.dst_pinn)     : null

  // Burton equation illustration values
  const bz = parseFloat(vals.bz)
  const burtonQ = bz < 0 ? (-bz * 0.5).toFixed(2) : '0.00'

  return (
    <div className="forecast-page">
      <header className="page-header">
        <div style={{position:'relative'}}>
          <div className="page-num" aria-hidden="true">02</div>
          <div className="page-eyebrow">PINN-LSTM · Prediction Engine</div>
          <h1 className="page-title" style={{fontFamily:'var(--font-display)',fontSize:'clamp(32px,4vw,52px)',fontWeight:800,letterSpacing:'-0.04em',lineHeight:0.95}}>Dst<br/>Forecast</h1>
          <p className="page-sub" style={{marginTop:8}}>Predict the geomagnetic Dst index from current solar wind parameters</p>
        </div>
      </header>

      <div className="forecast-layout">

        {/* ── Input form ─────────────────────────── */}
        <div className="form-column">
          <form className="input-panel card" onSubmit={submit}>
            <div className="panel-header">
              <span className="section-title">Solar Wind Input Parameters</span>
              {!apiOnline && <span className="badge badge-s1">API offline</span>}
            </div>

            {FIELDS.map(f => (
              <div className="field" key={f.key}>
                <div className="field-header">
                  <label className="field-label">{f.label}</label>
                  <span className="field-unit mono">{vals[f.key]} {f.unit}</span>
                </div>
                <input
                  type="range"
                  min={f.min} max={f.max} step={f.step}
                  value={vals[f.key]}
                  onChange={e => update(f.key, e.target.value)}
                  className="field-range"
                  style={{ '--pct': `${((parseFloat(vals[f.key]) - f.min) / (f.max - f.min)) * 100}%` }}
                />
                <div className="field-bounds">
                  <span className="mono">{f.min}</span>
                  <span className="mono">{f.max} {f.unit}</span>
                </div>
                <p className="field-note">{f.note}</p>
              </div>
            ))}

            <button className="run-btn" type="submit" disabled={loading}>
              {loading ? <><span className="btn-spinner" /> Running inference…</> : 'Run Prediction'}
            </button>

            {error && <div className="error-box">{error}</div>}
          </form>

          {/* Burton equation panel */}
          <div className="physics-panel card">
            <div className="section-title">Burton Equation (Physical Constraint)</div>
            <div className="eq-block">
              <span className="eq-text mono">dDst/dt = Q(E) − Dst / τ</span>
            </div>
            <div className="eq-vars">
              <div className="eq-var">
                <span className="ev-name mono">Q(Bz)</span>
                <span className="ev-val mono" style={{ color: bz < 0 ? 'var(--s2)' : 'var(--s0)' }}>
                  {burtonQ} nT/h
                </span>
                <span className="ev-desc">Energy injection term — active when Bz &lt; 0</span>
              </div>
              <div className="eq-var">
                <span className="ev-name mono">τ</span>
                <span className="ev-val mono">7.7 h</span>
                <span className="ev-desc">Magnetospheric recovery time constant</span>
              </div>
              <div className="eq-var">
                <span className="ev-name mono">λ</span>
                <span className="ev-val mono">0.01</span>
                <span className="ev-desc">Physics loss weight in training</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Result panel ───────────────────────── */}
        <div className="result-column">
          {result ? (
            <>
              {/* Comparison table */}
              <div className="result-panel card">
                <div className="section-title">Prediction Results</div>
                <table className="result-table">
                  <thead>
                    <tr>
                      <th>Model</th>
                      <th>Dst Prediction</th>
                      <th>Storm Classification</th>
                      <th>Architecture</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="model-name">LSTM Baseline</td>
                      <td className="mono dst-val" style={{ color: scB ? `var(--s${scB.sev})` : 'inherit' }}>
                        {result.dst_baseline} nT
                      </td>
                      <td><span className={`badge ${scB?.cls}`}>{scB?.label}</span></td>
                      <td className="arch-cell">2-layer LSTM · MSE loss</td>
                    </tr>
                    <tr className="pinn-row">
                      <td className="model-name">
                        PINN-LSTM
                        <span className="model-badge">Recommended</span>
                      </td>
                      <td className="mono dst-val" style={{ color: scP ? `var(--s${scP.sev})` : 'inherit' }}>
                        {result.dst_pinn} nT
                      </td>
                      <td><span className={`badge ${scP?.cls}`}>{scP?.label}</span></td>
                      <td className="arch-cell">2-layer LSTM · MSE + Burton loss</td>
                    </tr>
                  </tbody>
                </table>

                <div className="delta-row">
                  <span className="delta-label">PINN − Baseline difference:</span>
                  <span className="delta-val mono">
                    {(result.dst_pinn - result.dst_baseline).toFixed(1)} nT
                  </span>
                  <span className="delta-note">
                    PINN-LSTM improves by up to 9.2 nT RMSE on intense storms (Dst &lt; −100 nT)
                  </span>
                </div>
              </div>

              {/* Input summary */}
              <div className="input-summary card">
                <div className="section-title">Input Summary</div>
                <div className="is-grid">
                  {[
                    { l: 'Bz (GSM)',         v: `${result.input.bz} nT` },
                    { l: 'Proton Density',   v: `${result.input.density} n/cm³` },
                    { l: 'SW Speed',         v: `${result.input.speed} km/s` },
                    { l: 'Flow Pressure',    v: `${result.input.pressure} nPa` },
                  ].map(i => (
                    <div className="is-item" key={i.l}>
                      <span className="is-label">{i.l}</span>
                      <span className="is-val mono">{i.v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Interpretation */}
              <div className="interp-panel card">
                <div className="section-title">Physical Interpretation</div>
                <div className="interp-body">
                  {parseFloat(vals.bz) < -5 ? (
                    <p>Southward Bz (Bz = {vals.bz} nT) drives dayside magnetic reconnection, allowing solar wind energy to enter the magnetosphere. The Burton energy injection term Q = <span className="mono">{burtonQ} nT/h</span> is non-zero.</p>
                  ) : (
                    <p>Northward Bz conditions (Bz = {vals.bz} nT) suppress energy injection into the magnetosphere. The ring current is expected to recover toward quiet levels with τ = 7.7 h.</p>
                  )}
                  <p style={{ marginTop: 8 }}>
                    The 24-hour temporal context window provides the LSTM with the history of solar wind evolution preceding the current measurement.
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="placeholder-panel card">
              <div className="ph-icon">◎</div>
              <h3>Configure Solar Wind Parameters</h3>
              <p>
                Adjust the input parameters on the left panel and click <strong>Run Prediction</strong> to obtain
                Dst index forecasts from both the LSTM Baseline and PINN-LSTM models.
              </p>
              <div className="ph-details">
                <div className="ph-row">
                  <span className="ph-key mono">Sequence length</span>
                  <span className="ph-val">24 h (last 23 h from OMNI + input)</span>
                </div>
                <div className="ph-row">
                  <span className="ph-key mono">Prediction horizon</span>
                  <span className="ph-val">T+1 hour (next hour Dst)</span>
                </div>
                <div className="ph-row">
                  <span className="ph-key mono">Normalization</span>
                  <span className="ph-val">MinMax scaler fitted on train set (1981–2011)</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
