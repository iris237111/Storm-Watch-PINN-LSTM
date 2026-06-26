import './About.css'

const REF = [
  { authors: 'Burton, R.K., McPherron, R.L., Russell, C.T.', year: 1975, title: 'An empirical relationship between interplanetary conditions and Dst', journal: 'J. Geophys. Res. 80(31), 4204–4214' },
  { authors: 'Hochreiter, S., Schmidhuber, J.', year: 1997, title: 'Long Short-Term Memory', journal: 'Neural Computation 9(8), 1735–1780' },
  { authors: 'Raissi, M., Perdikaris, P., Karniadakis, G.E.', year: 2019, title: 'Physics-informed neural networks: A deep learning framework for solving forward and inverse problems involving nonlinear PDEs', journal: 'J. Comput. Phys. 378, 686–707' },
  { authors: 'King, J.H., Papitashvili, N.E.', year: 2005, title: 'Solar wind spatial scales in and comparisons of hourly Wind and ACE plasma and magnetic field data', journal: 'J. Geophys. Res. 110, A02104' },
]

export default function About() {
  return (
    <div className="about-page">
      <header className="page-header">
        <div>
          <h1 className="page-title">Methodology</h1>
          <p className="page-sub">Scientific background, model architecture, and dataset documentation</p>
        </div>
      </header>

      <div className="about-layout">
        <div className="about-main">

          {/* ── Problem statement ─────────────────── */}
          <section className="about-section card">
            <h2 className="section-h2">1. Problem Statement</h2>
            <p>
              Geomagnetic storms are driven by the interaction of solar wind with Earth's magnetosphere. The <strong>Dst (Disturbance Storm Time) index</strong> quantifies the global perturbation of the horizontal magnetic field component at low latitudes, measured in nanotesla (nT). A Dst value more negative than −50 nT indicates a geomagnetic storm.
            </p>
            <p>
              Accurate short-term prediction of Dst (T+1 hour) from real-time solar wind measurements is critical for protecting satellite systems, power grids, and GPS infrastructure from storm-induced damage.
            </p>
            <p>
              This project frames Dst prediction as a <strong>supervised time-series regression</strong> problem: given a 24-hour window of solar wind parameters (Bz, proton density, plasma velocity, flow pressure), predict the Dst index for the next hour.
            </p>
          </section>

          {/* ── Dataset ───────────────────────────── */}
          <section className="about-section card">
            <h2 className="section-h2">2. Dataset — NASA OMNI</h2>
            <p>
              Data were obtained from the <strong>NASA OMNIWeb service</strong> (King &amp; Papitashvili, 2005), which provides merged L1 solar wind data from multiple spacecraft including ACE, Wind, and Geotail.
            </p>
            <div className="data-grid">
              {[
                { l: 'Time period',       v: '1981–2023 (42 years)' },
                { l: 'Resolution',        v: 'Hourly averages' },
                { l: 'Total samples',     v: '376,920 hours' },
                { l: 'Missing values',    v: '~18% (interpolated)' },
                { l: 'Train set',         v: '1981–2011 · 263,844 h' },
                { l: 'Validation set',    v: '2011–2017 · 56,538 h' },
                { l: 'Test set',          v: '2017–2023 · 56,538 h' },
              ].map(d => (
                <div className="data-row" key={d.l}>
                  <span className="dr-label">{d.l}</span>
                  <span className="dr-val mono">{d.v}</span>
                </div>
              ))}
            </div>
            <p style={{ marginTop: 14 }}>
              Missing values (coded as 999.9 / 9999.0 in the NASA archive) were replaced with linear interpolation. The Dst column had no missing values in the OMNI2 archive.
            </p>
          </section>

          {/* ── Features ──────────────────────────── */}
          <section className="about-section card">
            <h2 className="section-h2">3. Input Features</h2>
            <table className="feat-table">
              <thead>
                <tr>
                  <th>Variable</th><th>Unit</th><th>Range</th><th>Physical Significance</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Bz (GSM)', 'nT', '−57.8 → +41.6', 'North–south component of IMF. Southward Bz enables dayside reconnection.'],
                  ['Proton Density', 'n/cm³', '0.1 → 137.2', 'Solar wind particle density. High values amplify ram pressure.'],
                  ['SW Speed', 'km/s', '209 → 1,189', 'Bulk velocity of solar wind plasma. CME events elevate speed significantly.'],
                  ['Flow Pressure', 'nPa', '0.03 → 71.0', 'Dynamic pressure P = ½ρv². Compresses and distorts the magnetopause.'],
                ].map(r => (
                  <tr key={r[0]}>
                    <td className="mono">{r[0]}</td>
                    <td className="mono">{r[1]}</td>
                    <td className="mono">{r[2]}</td>
                    <td>{r[3]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* ── Burton equation ───────────────────── */}
          <section className="about-section card">
            <h2 className="section-h2">4. Physical Constraint — Burton Equation</h2>
            <p>
              The <strong>Burton equation</strong> (Burton et al., 1975) is an empirical differential equation that describes the evolution of Dst as a function of solar wind energy input and natural magnetospheric recovery:
            </p>
            <div className="eq-display">
              <div className="eq-main mono">dDst / dt = Q(E) − Dst / τ</div>
              <div className="eq-legend">
                <div className="eql-row"><span className="mono">Q(E)</span><span>Energy injection rate — proportional to −Bz when Bz &lt; 0; zero otherwise</span></div>
                <div className="eql-row"><span className="mono">τ</span><span>Recovery time constant: τ = 7.7 h (empirically determined)</span></div>
                <div className="eql-row"><span className="mono">Dst</span><span>Disturbance Storm Time index (nT) — target variable</span></div>
              </div>
            </div>
            <p>
              In the PINN-LSTM, this equation is incorporated as an additional loss term during training:
            </p>
            <div className="eq-display small">
              <div className="eq-main mono">L<sub>total</sub> = L<sub>MSE</sub> + λ · L<sub>Burton</sub></div>
            </div>
            <p>
              where L<sub>Burton</sub> measures the residual violation of the Burton equation at each prediction step, and λ = 0.01 is the physics loss weight selected via validation. This constraint does not add any learnable parameters but acts as an inductive bias that regularises the learned Dst trajectory.
            </p>
          </section>

          {/* ── References ────────────────────────── */}
          <section className="about-section card">
            <h2 className="section-h2">5. References</h2>
            <div className="refs">
              {REF.map((r, i) => (
                <div className="ref-item" key={i}>
                  <span className="ref-num mono">[{i+1}]</span>
                  <div className="ref-body">
                    <span className="ref-authors">{r.authors} ({r.year}).</span>
                    {' '}<em>{r.title}.</em>
                    {' '}<span className="ref-journal">{r.journal}.</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

        </div>

        {/* ── Sidebar facts ──────────────────────── */}
        <aside className="about-aside">
          <div className="card aside-card">
            <div className="section-title">Key Numbers</div>
            {[
              { l: 'Training samples',    v: '263,820' },
              { l: 'Sequence length',     v: '24 h' },
              { l: 'Features',            v: '4' },
              { l: 'LSTM layers',         v: '2' },
              { l: 'Hidden units',        v: '64' },
              { l: 'Parameters',          v: '51,265' },
              { l: 'Physics weight λ',    v: '0.01' },
              { l: 'Recovery time τ',     v: '7.7 h' },
              { l: 'PINN RMSE',           v: '8.91 nT' },
              { l: 'Correlation',         v: '0.8123' },
              { l: 'Storm improvement',   v: '−9.21 nT' },
            ].map(s => (
              <div className="kv-row" key={s.l}>
                <span className="kv-label">{s.l}</span>
                <span className="kv-val mono">{s.v}</span>
              </div>
            ))}
          </div>

          <div className="card aside-card">
            <div className="section-title">Storm Classification</div>
            {[
              { cls: 'badge-s0', label: 'Quiet',    range: 'Dst > −30 nT' },
              { cls: 'badge-s1', label: 'Minor',    range: '−50 to −30 nT' },
              { cls: 'badge-s2', label: 'Moderate', range: '−100 to −50 nT' },
              { cls: 'badge-s3', label: 'Intense',  range: '−200 to −100 nT' },
              { cls: 'badge-s4', label: 'Extreme',  range: 'Dst < −200 nT' },
            ].map(l => (
              <div className="sc-row" key={l.label}>
                <span className={`badge ${l.cls}`}>{l.label}</span>
                <span className="sc-range mono">{l.range}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  )
}
