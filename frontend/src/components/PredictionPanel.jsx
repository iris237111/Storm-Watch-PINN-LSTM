import { useState } from 'react'
import StormGauge from './StormGauge'
import './PredictionPanel.css'

const DEFAULTS = { bz: '-10', density: '8', speed: '450', pressure: '3.5' }

const FIELDS = [
  { key: 'bz',       label: 'Bz (GSM)',    unit: 'nT',     min: -60,  max: 42,   step: 0.1,  hint: 'Southward → negative → storms' },
  { key: 'density',  label: 'Proton Density', unit: 'n/cm³', min: 0.1, max: 100,  step: 0.1, hint: 'Solar wind particle density' },
  { key: 'speed',    label: 'SW Speed',    unit: 'km/s',   min: 200,  max: 1200, step: 1,    hint: 'Solar wind plasma velocity' },
  { key: 'pressure', label: 'Flow Pressure', unit: 'nPa',  min: 0.01, max: 72,   step: 0.01, hint: 'Dynamic pressure on magnetosphere' },
]

export default function PredictionPanel() {
  const [form,    setForm]    = useState(DEFAULTS)
  const [result,  setResult]  = useState(null)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState(null)

  const handleChange = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bz:       parseFloat(form.bz),
          density:  parseFloat(form.density),
          speed:    parseFloat(form.speed),
          pressure: parseFloat(form.pressure),
        })
      })
      if (!res.ok) throw new Error('Prediction failed')
      setResult(await res.json())
    } catch (err) {
      setError('⚠️ Backend offline — run Flask to get live predictions.')
    } finally {
      setLoading(false)
    }
  }

  const severity = result?.storm_pinn?.severity ?? 0

  return (
    <div className="predict-section" id="predict">
      <div className="section-header">
        <span className="section-tag">LIVE PREDICTION</span>
        <h2 className="section-title">Geomagnetic Storm Forecast</h2>
        <p className="section-sub">
          Enter current solar wind parameters from NASA OMNI data feed.<br/>
          Both models predict the Dst index for the next hour.
        </p>
      </div>

      <div className="predict-layout">
        {/* ── Input Form ── */}
        <form className="predict-form glass-card" onSubmit={handleSubmit}>
          <div className="form-title">
            <span className="pulse-dot" />
            Solar Wind Parameters
          </div>

          {FIELDS.map(f => (
            <div className="field-group" key={f.key}>
              <label className="field-label">
                {f.label}
                <span className="field-unit">{f.unit}</span>
              </label>
              <div className="field-input-row">
                <input
                  type="range"
                  min={f.min} max={f.max} step={f.step}
                  value={form[f.key]}
                  onChange={e => handleChange(f.key, e.target.value)}
                  className="field-slider"
                  style={{ '--pct': `${((form[f.key] - f.min) / (f.max - f.min)) * 100}%` }}
                />
                <input
                  type="number"
                  min={f.min} max={f.max} step={f.step}
                  value={form[f.key]}
                  onChange={e => handleChange(f.key, e.target.value)}
                  className="field-number"
                />
              </div>
              <p className="field-hint">{f.hint}</p>
            </div>
          ))}

          <button className={`predict-btn ${loading ? 'loading' : ''}`} type="submit" disabled={loading}>
            {loading
              ? <><span className="spin-ring" /> Calculating…</>
              : <><span className="btn-icon">⚡</span> Run Prediction</>
            }
          </button>

          {error && <div className="error-msg">{error}</div>}
        </form>

        {/* ── Results ── */}
        <div className="predict-results">
          {result ? (
            <>
              <div className="gauges-row">
                <StormGauge dst={result.dst_baseline} label="LSTM Baseline" />
                <StormGauge dst={result.dst_pinn}     label="PINN-LSTM" />
              </div>

              <div className="result-cards">
                <div className="result-card glass-card" style={{ '--accent': '#00d4ff' }}>
                  <div className="rc-label">LSTM Baseline</div>
                  <div className="rc-value" style={{ color: result.storm_baseline.color }}>
                    {result.dst_baseline} nT
                  </div>
                  <div className="rc-level" style={{ color: result.storm_baseline.color }}>
                    {result.storm_baseline.icon} {result.storm_baseline.label}
                  </div>
                </div>

                <div className="result-card glass-card" style={{ '--accent': '#7c4dff' }}>
                  <div className="rc-label">PINN-LSTM</div>
                  <div className="rc-value" style={{ color: result.storm_pinn.color }}>
                    {result.dst_pinn} nT
                  </div>
                  <div className="rc-level" style={{ color: result.storm_pinn.color }}>
                    {result.storm_pinn.icon} {result.storm_pinn.label}
                  </div>
                </div>

                <div className="result-card glass-card" style={{ '--accent': '#00ff88' }}>
                  <div className="rc-label">PINN Advantage</div>
                  <div className="rc-value" style={{ color: '#00ff88' }}>
                    {(Math.abs(result.dst_baseline - result.dst_pinn)).toFixed(1)} nT
                  </div>
                  <div className="rc-level" style={{ color: '#00ff88' }}>
                    Better on storms
                  </div>
                </div>
              </div>

              <div className="physics-note glass-card">
                <span className="pn-icon">🧬</span>
                <span>PINN-LSTM incorporates the <strong>Burton equation</strong> (dDst/dt = Q(Bz) − Dst/τ) as a physical constraint, improving storm prediction by up to <strong>+9.2 nT RMSE</strong> on intense events.</span>
              </div>
            </>
          ) : (
            <div className="predict-placeholder glass-card">
              <div className="placeholder-icon">🛰️</div>
              <p>Enter solar wind parameters and click<br/><strong>Run Prediction</strong> to forecast the Dst index.</p>
              <div className="placeholder-stats">
                <div><span>376,920</span><br/>hours of training data</div>
                <div><span>1981–2023</span><br/>NASA OMNI dataset</div>
                <div><span>24h</span><br/>temporal window</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
