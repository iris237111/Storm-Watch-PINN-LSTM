import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import SpaceBg   from './components/SpaceBg'
import Layout    from './components/Layout'
import Landing   from './pages/Landing'
import Dashboard from './pages/Dashboard'
import Forecast  from './pages/Forecast'
import Models    from './pages/Models'
import Archive   from './pages/Archive'
import Alerts    from './pages/Alerts'
import { api, FALLBACK } from './lib/api'

export default function App() {
  const [apiOk,   setApiOk]   = useState(false)
  const [results, setResults] = useState(null)

  useEffect(() => {
    api.health()
      .then(() => { setApiOk(true); return api.results() })
      .then(setResults)
      .catch(() => { setApiOk(false); setResults(FALLBACK.results) })
  }, [])

  return (
    <BrowserRouter>
      <Routes>
        {/* Landing — standalone, no Layout */}
        <Route path="/" element={<Landing apiOk={apiOk} />} />

        {/* App pages — wrapped in Layout + SpaceBg */}
        <Route path="/dashboard" element={<><SpaceBg /><Layout apiStatus={apiOk}><Dashboard /></Layout></>} />
        <Route path="/forecast"  element={<><SpaceBg /><Layout apiStatus={apiOk}><Forecast  apiOnline={apiOk} /></Layout></>} />
        <Route path="/models"    element={<><SpaceBg /><Layout apiStatus={apiOk}><Models    results={results} /></Layout></>} />
        <Route path="/archive"   element={<><SpaceBg /><Layout apiStatus={apiOk}><Archive   /></Layout></>} />
        <Route path="/alerts"    element={<><SpaceBg /><Layout apiStatus={apiOk}><Alerts    apiOnline={apiOk} /></Layout></>} />
      </Routes>
    </BrowserRouter>
  )
}
