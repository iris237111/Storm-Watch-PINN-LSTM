import { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, ResponsiveContainer } from 'recharts'
import { stormClass } from '../lib/api'
import './Archive.css'

const NOTABLE_STORMS = [
  { date: '2003-10-29', name: 'Halloween Storm',      dst: -383, bz: -57.8, speed: 1850, class: 4 },
  { date: '2003-11-20', name: 'November 2003',        dst: -422, bz: -52.0, speed: 620,  class: 4 },
  { date: '2001-11-06', name: 'November 2001',        dst: -292, bz: -41.3, speed: 710,  class: 3 },
  { date: '1989-03-13', name: 'Quebec Blackout',      dst: -589, bz: -35.0, speed: 760,  class: 4 },
  { date: '2005-05-15', name: 'May 2005 Storm',       dst: -247, bz: -36.1, speed: 625,  class: 3 },
  { date: '2015-03-17', name: 'St. Patrick\'s Day',   dst: -223, bz: -29.8, speed: 660,  class: 3 },
  { date: '2017-09-07', name: 'September X9.3 Flare', dst: -124, bz: -21.5, speed: 582,  class: 2 },
  { date: '2022-02-03', name: 'Starlink Storm',       dst: -99,  bz: -18.3, speed: 520,  class: 2 },
  { date: '2019-08-05', name: 'August 2019',          dst: -59,  bz: -15.2, speed: 440,  class: 1 },
  { date: '2023-04-23', name: 'April 2023',           dst: -212, bz: -28.4, speed: 590,  class: 3 },
]

const DIST_DATA = [
  { name: 'Quiet',    count: 337069, pct: 89.4 },
  { name: 'Minor',    count: 33490,  pct: 8.88 },
  { name: 'Moderate', count: 5903,   pct: 1.57 },
  { name: 'Intense',  count: 406,    pct: 0.108 },
  { name: 'Extreme',  count: 52,     pct: 0.014 },
]
const BAR_COLORS = ['var(--s0)', 'var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)']

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tt">
      <div className="tt-label">{label}</div>
      <div style={{ fontFamily: 'IBM Plex Mono', fontSize: 12, color: '#e2e8f0' }}>
        {payload[0].value.toLocaleString()} hours
      </div>
    </div>
  )
}

export default function Archive() {
  const [filter, setFilter] = useState('all')
  const [sort,   setSort]   = useState({ key: 'dst', dir: 'asc' })

  const filtered = NOTABLE_STORMS.filter(s =>
    filter === 'all' || s.class === parseInt(filter)
  )
  const sorted = [...filtered].sort((a, b) => {
    const av = a[sort.key], bv = b[sort.key]
    return sort.dir === 'asc' ? (av < bv ? -1 : 1) : (av > bv ? -1 : 1)
  })

  const toggleSort = key => setSort(s =>
    s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }
  )

  return (
    <div className="archive-page">
      <header className="page-header">
        <div style={{position:'relative'}}>
          <div className="page-num" aria-hidden="true">04</div>
          <div className="page-eyebrow">Chronology · NASA OMNI</div>
          <h1 className="page-title" style={{fontFamily:'var(--font-display)',fontSize:'clamp(32px,4vw,52px)',fontWeight:800,letterSpacing:'-0.04em',lineHeight:0.95}}>Storm<br/>Archive</h1>
          <p className="page-sub" style={{marginTop:8}}>42-year catalogue of geomagnetic events · NASA OMNI 1981–2023</p>
        </div>
      </header>

      {/* ── Stats summary ─────────────────────────── */}
      <div className="archive-stats">
        {[
          { label: 'Total Hours',        val: '376,920', sub: '1981–2023' },
          { label: 'Record Minimum Dst', val: '−589 nT', sub: 'March 1989' },
          { label: 'Mean Dst',           val: '−15.0 nT', sub: 'All hours' },
          { label: 'Intense Events',     val: '406 h',    sub: 'Dst < −200 nT' },
          { label: 'Extreme Events',     val: '52 h',     sub: 'Dst < −350 nT' },
        ].map(s => (
          <div className="astat card" key={s.label}>
            <div className="astat-val mono">{s.val}</div>
            <div className="astat-label">{s.label}</div>
            <div className="astat-sub">{s.sub}</div>
          </div>
        ))}
      </div>

      {/* ── Distribution chart ─────────────────────── */}
      <div className="card dist-card">
        <div className="section-title">Storm Frequency Distribution (log scale)</div>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={DIST_DATA} margin={{ top: 8, right: 20, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="2 4" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
            <YAxis scale="log" domain={['auto', 'auto']} tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
            <Tooltip content={<ChartTooltip />} />
            <Bar dataKey="count" radius={[4,4,0,0]}>
              {DIST_DATA.map((_, i) => <Cell key={i} fill={BAR_COLORS[i]} fillOpacity={0.75} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* ── Notable storms table ───────────────────── */}
      <div className="card table-card">
        <div className="table-header">
          <span className="section-title">Notable Geomagnetic Storm Events</span>
          <div className="filter-row">
            {['all', '1', '2', '3', '4'].map(v => (
              <button
                key={v}
                className={`filter-btn ${filter === v ? 'active' : ''}`}
                onClick={() => setFilter(v)}
              >
                {v === 'all' ? 'All' : ['Minor','Moderate','Intense','Extreme'][parseInt(v)-1]}
              </button>
            ))}
          </div>
        </div>
        <div className="table-scroll">
          <table className="storm-table">
            <thead>
              <tr>
                {[
                  { k: 'date',  l: 'Date'         },
                  { k: 'name',  l: 'Event'        },
                  { k: 'dst',   l: 'Min Dst (nT)' },
                  { k: 'bz',    l: 'Peak Bz (nT)' },
                  { k: 'speed', l: 'Speed (km/s)' },
                  { k: 'class', l: 'Classification' },
                ].map(col => (
                  <th key={col.k} onClick={() => toggleSort(col.k)} className="sortable">
                    {col.l} {sort.key === col.k ? (sort.dir === 'asc' ? '↑' : '↓') : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map(s => {
                const sc = stormClass(s.dst)
                return (
                  <tr key={s.date}>
                    <td className="mono date-cell">{s.date}</td>
                    <td className="event-name">{s.name}</td>
                    <td className="mono" style={{ color: `var(--s${s.class})` }}>{s.dst}</td>
                    <td className="mono bz-cell" style={{ color: s.bz < -20 ? 'var(--s2)' : 'var(--text-secondary)' }}>{s.bz}</td>
                    <td className="mono">{s.speed}</td>
                    <td><span className={`badge ${sc.cls}`}>{sc.label}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="table-note">
          Data sourced from NASA OMNI Web. Dst values represent minimum hourly averages.
        </div>
      </div>
    </div>
  )
}
