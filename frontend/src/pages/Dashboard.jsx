import { useState, useEffect, useCallback } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { stormClass } from '../lib/api'
import { fetchLiveSolarWind, fetchDstHistory } from '../lib/noaa'
import SolarSystem3D from '../components/SolarSystem3D'
import './Dashboard.css'

function useLiveData() {
  const [tel,       setTel]       = useState(null)
  const [dstHist,   setDstHist]   = useState(null)
  const [isLive,    setIsLive]    = useState(false)
  const [lastFetch, setLastFetch] = useState(null)
  const [loading,   setLoading]   = useState(true)

  const refresh = useCallback(async () => {
    const data = await fetchLiveSolarWind()
    if (data && data.live && data.bz !== null && data.speed !== null) {
      setTel({ bz: data.bz, speed: data.speed, density: data.density ?? null, pressure: data.pressure ?? null })
      setIsLive(true)
      setLastFetch(new Date())
    } else {
      setTel(null)
      setIsLive(false)
    }
    setLoading(false)
  }, [])

  const refreshDst = useCallback(async () => {
    const rows = await fetchDstHistory(120)
    if (rows && rows.length > 0) setDstHist(rows)
    else setDstHist(null)
  }, [])

  useEffect(() => {
    refresh(); refreshDst()
    const id = setInterval(() => { refresh(); refreshDst() }, 60_000)
    return () => clearInterval(id)
  }, [refresh, refreshDst])

  return { tel, dstHist, isLive, lastFetch, loading }
}

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  const dst = payload[0].value
  const sc  = stormClass(dst)
  return (
    <div className="chart-tooltip">
      <span className="mono" style={{ color: '#e2e8f0' }}>{dst} nT</span>
      <span className={`badge ${sc.cls}`}>{sc.label}</span>
    </div>
  )
}

function bzClass(bz) {
  if (bz < -10) return 'bz-neg'
  if (bz < -3)  return 'bz-neg-mild'
  if (bz > 2)   return 'bz-pos'
  return 'bz-neu'
}

export default function Dashboard() {
  const { tel, dstHist, isLive, lastFetch, loading } = useLiveData()
  const sc = tel ? stormClass(tel.bz * 3.5) : null

  if (loading) return (
    <div className="dash-page">
      <div className="loading-state">
        <div className="loading-spinner"/>
        <p>Fetching live data…</p>
      </div>
    </div>
  )

  return (
    <div className="dash-page">

      {/* ── Header ───────────────────────────────── */}
      <div className="dash-header">
        <div style={{position:'relative'}}>
          <div className="page-num" aria-hidden="true">01</div>
          <div className="page-eyebrow">Mission Control · Real-Time</div>
          <h1 className="dash-title">Mission<br/>Dashboard</h1>
          <p className="dash-sub">Real-time solar wind · PINN-LSTM forecast · NOAA SWPC</p>
        </div>
        <div className="header-status">
          <span className={`live-dot ${isLive ? '' : 'dot-offline'}`}/>
          <span className="live-label">
            {isLive
              ? `LIVE · ${lastFetch ? lastFetch.toLocaleTimeString() : ''}`
              : 'OFFLINE'}
          </span>
        </div>
      </div>

      {/* ── Offline banner ───────────────────────── */}
      {!isLive && (
        <div className="offline-banner">
          <span className="ob-icon">⚠</span>
          <strong>Live data unavailable</strong> — check backend and internet connection.
        </div>
      )}

      {/* ── BENTO: hero Bz + 3 small cards ───────── */}
      <div className="bento-top">

        {/* Hero — Bz */}
        <div className={`card tc tc-hero ${!isLive || !tel ? 'unavail-card' : ''}`}>
          <span className="tc-label">Bz · Interplanetary Magnetic Field</span>
          <div>
            <div className="tc-num">
              <span className={`tc-val ${tel ? bzClass(tel.bz) : ''}`}>
                {tel ? (tel.bz > 0 ? '+' : '') + tel.bz.toFixed(1) : '—'}
              </span>
              <span className="tc-unit">nT</span>
            </div>
            <div className="tc-status">
              {tel
                ? tel.bz < -10
                  ? 'Strongly southward — active reconnection'
                  : tel.bz < -3
                  ? 'Southward — storm driver active'
                  : tel.bz > 2
                  ? 'Northward — magnetosphere stable'
                  : 'Near-neutral — quiet conditions'
                : 'No signal'}
            </div>
          </div>
        </div>

        {/* Right column: Speed, Density, Pressure */}
        <div className="bento-right">

          <div className={`card tc tc-small ${!isLive || !tel ? 'unavail-card' : ''}`}>
            <span className="tc-label">Solar Wind Speed</span>
            <div className="tc-num">
              <span className="tc-val">
                {tel ? Math.round(tel.speed) : '—'}
              </span>
              <span className="tc-unit">km/s</span>
            </div>
            <div className="tc-status">
              {tel
                ? tel.speed > 600 ? 'Elevated — CME possible'
                : tel.speed > 450 ? 'Active'
                : 'Nominal'
                : ''}
            </div>
          </div>

          <div className={`card tc tc-small ${!isLive || !tel ? 'unavail-card' : ''}`}>
            <span className="tc-label">Proton Density</span>
            <div className="tc-num">
              <span className="tc-val">
                {tel?.density != null ? tel.density.toFixed(1) : '—'}
              </span>
              <span className="tc-unit">n/cm³</span>
            </div>
            <div className="tc-status">
              {tel?.density != null
                ? tel.density > 20 ? 'Elevated' : 'Nominal'
                : ''}
            </div>
          </div>

          <div className={`card tc tc-small ${!isLive || !tel ? 'unavail-card' : ''}`}>
            <span className="tc-label">Dynamic Pressure</span>
            <div className="tc-num">
              <span className="tc-val">
                {tel?.pressure != null ? tel.pressure.toFixed(2) : '—'}
              </span>
              <span className="tc-unit">nPa</span>
            </div>
            <div className="tc-status">
              {tel?.pressure != null ? 'Magnetospheric ram pressure' : ''}
            </div>
          </div>

        </div>
      </div>

      {/* ── 3D scene ─────────────────────────────── */}
      <div className="card scene-panel">
        <SolarSystem3D bz={tel?.bz ?? 0} isLive={isLive} />
      </div>

      {/* ── Chart + Storm status ─────────────────── */}
      <div className="dash-bottom">

        <div className="card chart-panel">
          <div className="card-header">
            <span className="section-title">Dst Index — Recent History</span>
            <span className="chart-note">
              {dstHist ? `${dstHist.length} h · hourly` : 'Unavailable'}
            </span>
          </div>
          {dstHist ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={dstHist} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 4" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="h"
                  tick={{ fill: 'rgba(241,245,249,0.26)', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                  tickFormatter={h => `${h}h`} interval={12}/>
                <YAxis tick={{ fill: 'rgba(241,245,249,0.26)', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                  domain={['auto', 5]}/>
                <Tooltip content={<CustomTooltip />} />
                <ReferenceLine y={-50}  stroke="rgba(250,204,21,.3)"  strokeDasharray="3 3"
                  label={{ value: 'Minor',    fill: 'rgba(250,204,21,.5)',  fontSize: 9, position: 'right' }}/>
                <ReferenceLine y={-100} stroke="rgba(251,146,60,.3)" strokeDasharray="3 3"
                  label={{ value: 'Moderate', fill: 'rgba(251,146,60,.5)', fontSize: 9, position: 'right' }}/>
                <Line type="monotone" dataKey="dst" stroke="var(--accent)" strokeWidth={1.5}
                  dot={false} activeDot={{ r: 3, fill: 'var(--accent)' }}/>
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-unavail">—</div>
          )}
        </div>

        <div className="card status-panel">
          <div className="card-header">
            <span className="section-title">Geomagnetic Conditions</span>
          </div>
          {sc ? (
            <div className="status-body">
              <div className="status-main">
                <span className={`badge badge-big ${sc.cls}`}>{sc.label}</span>
                <p className="status-desc">
                  {tel.bz < -10
                    ? 'Strong southward Bz. Significant geomagnetic activity expected.'
                    : tel.bz < -3
                    ? 'Southward Bz. Elevated activity. Disturbed conditions likely.'
                    : 'Nominal. Bz northward — quiet conditions expected.'}
                </p>
              </div>
              <div className="kp-scale">
                <div className="kp-title">Severity Scale (Dst)</div>
                {[
                  { label: 'Quiet',    range: '> −30 nT',     cls: 'badge-s0' },
                  { label: 'Minor',    range: '−50 to −30',    cls: 'badge-s1' },
                  { label: 'Moderate', range: '−100 to −50',   cls: 'badge-s2' },
                  { label: 'Intense',  range: '−200 to −100',  cls: 'badge-s3' },
                  { label: 'Extreme',  range: '< −200 nT',     cls: 'badge-s4' },
                ].map(l => (
                  <div className="kp-row" key={l.label}>
                    <span className={`badge ${l.cls}`}>{l.label}</span>
                    <span className="kp-range mono">{l.range}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="chart-unavail">—</div>
          )}
        </div>
      </div>

      {/* ── Stats strip ──────────────────────────── */}
      <div className="stats-strip">
        {[
          { label: 'Training Data',   val: '376,920 h', sub: '1981–2011' },
          { label: 'PINN-LSTM RMSE',  val: '8.91 nT',   sub: 'vs 9.36 baseline' },
          { label: 'Correlation',     val: '0.812',      sub: 'Pearson r' },
          { label: 'Storm RMSE',      val: '48.9 nT',    sub: '−9.2 vs baseline' },
          { label: 'Sequence Window', val: '24 h',       sub: 'temporal context' },
          { label: 'Dataset Period',  val: '42 yr',      sub: '1981–2023' },
        ].map(s => (
          <div className="stat-item card" key={s.label}>
            <div className="stat-val mono">{s.val}</div>
            <div className="stat-label">{s.label}</div>
            <div className="stat-sub">{s.sub}</div>
          </div>
        ))}
      </div>

    </div>
  )
}
