const BASE = '/api'

const get  = url => fetch(BASE + url).then(r => { if (!r.ok) throw new Error(r.status); return r.json() })
const post = (url, body) => fetch(BASE + url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body)
}).then(r => { if (!r.ok) throw new Error(r.status); return r.json() })

export const api = {
  health:     () => get('/health'),
  results:    () => get('/results'),
  stormStats: () => get('/storm-stats'),
  recentData: (hours = 720) => get(`/recent-data?hours=${hours}`),
  predict:    params => post('/predict', params),
}

/* ── Static fallback data (demo mode) ──────────────── */
export const FALLBACK = {
  results: {
    baseline: { name: 'LSTM Baseline', rmse: 9.36, mae: 6.88, corr: 0.7868 },
    pinn:     { name: 'PINN-LSTM',     rmse: 8.91, mae: 6.65, corr: 0.8123 },
    improvement: { rmse: 0.45, mae: 0.23, corr: 0.0255 },
    storm_performance: {
      rmse_baseline: 58.10, rmse_pinn: 48.89,
      mae_baseline:  51.09, mae_pinn:  40.73,
    }
  },
  stormStats: {
    calm: 337069, light: 33490, moderate: 5903,
    intense: 406, extreme: 52, total: 376920,
    min_dst: -589, max_dst: 81, mean_dst: -15.04,
  }
}

export const stormClass = dst => {
  const v = Math.abs(dst ?? 0)
  if (v < 30)  return { label: 'Quiet',          cls: 'badge-s0', sev: 0 }
  if (v < 50)  return { label: 'Minor Storm',    cls: 'badge-s1', sev: 1 }
  if (v < 100) return { label: 'Moderate Storm', cls: 'badge-s2', sev: 2 }
  if (v < 200) return { label: 'Intense Storm',  cls: 'badge-s3', sev: 3 }
  return             { label: 'Extreme Storm',   cls: 'badge-s4', sev: 4 }
}
