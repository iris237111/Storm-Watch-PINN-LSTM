/**
 * Real-time solar wind data — fetched via Flask backend proxy (/api/live-solar-wind)
 * The backend calls NOAA SWPC on the server side, avoiding browser CORS restrictions.
 *
 * Falls back to direct NOAA fetch if backend is offline (may fail due to CORS).
 */

const BACKEND = '/api'

export async function fetchLiveSolarWind() {
  // Primary: Flask proxy (no CORS issues)
  try {
    const res = await fetch(`${BACKEND}/live-solar-wind`)
    if (res.ok) {
      const data = await res.json()
      if (data.live && data.bz !== null && data.speed !== null) {
        return data
      }
    }
  } catch { /* fall through */ }

  // Fallback: direct NOAA (works if CORS allows it)
  try {
    const MAG    = 'https://services.swpc.noaa.gov/products/solar-wind/mag-1-minute.json'
    const PLASMA = 'https://services.swpc.noaa.gov/products/solar-wind/plasma-1-minute.json'

    const [magRes, plasmaRes] = await Promise.all([fetch(MAG), fetch(PLASMA)])
    if (!magRes.ok || !plasmaRes.ok) return null

    const magData    = await magRes.json()
    const plasmaData = await plasmaRes.json()

    const mag    = lastValid(magData,    [3])
    const plasma = lastValid(plasmaData, [1, 2])
    if (!mag || !plasma) return null

    const bz      = pf(mag[3])
    const density = pf(plasma[1])
    const speed   = pf(plasma[2])

    return {
      bz, by: pf(mag[2]), bt: pf(mag[4]),
      density, speed,
      pressure: (density && speed) ? +(1.67e-6 * density * speed ** 2).toFixed(3) : null,
      timestamp: mag[0],
      source: 'NOAA SWPC — ACE/DSCOVR L1 (direct)',
      live: true,
    }
  } catch {
    return null
  }
}

export async function fetchDstHistory(limit = 72) {
  // Primary: Flask proxy
  try {
    const res = await fetch(`${BACKEND}/dst-history?limit=${limit}`)
    if (res.ok) {
      const rows = await res.json()
      if (Array.isArray(rows) && rows.length > 0) {
        return rows.map((r, i) => ({ h: i, dst: r.dst, time: r.time }))
      }
    }
  } catch { /* fall through */ }

  // Fallback: direct NOAA
  try {
    const res = await fetch('https://services.swpc.noaa.gov/json/dst_all.json')
    if (!res.ok) return null
    const data = await res.json()
    return data.slice(-limit).map((d, i) => ({
      h: i, dst: d.dst, time: d.time_tag
    })).filter(d => d.dst !== null)
  } catch {
    return null
  }
}

function pf(v) {
  const n = parseFloat(v)
  return (!isNaN(n) && Math.abs(n) < 9999) ? n : null
}

function lastValid(rows, cols) {
  for (let i = rows.length - 1; i >= 1; i--) {
    if (cols.every(c => pf(rows[i][c]) !== null)) return rows[i]
  }
  return null
}
