import os, sys, json, smtplib
from dotenv import load_dotenv
load_dotenv()
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
import joblib
import urllib.request
from datetime import datetime
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from flask import Flask, jsonify, request
from flask_cors import CORS

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ── Model Definitions ─────────────────────────────────────────────────────────
class LSTMModel(nn.Module):
    def __init__(self):
        super().__init__()
        self.lstm = nn.LSTM(4, 64, 2, batch_first=True, dropout=0.2)
        self.fc = nn.Linear(64, 1)
    def forward(self, x):
        out, _ = self.lstm(x)
        return self.fc(out[:, -1, :])

# ── App Setup ─────────────────────────────────────────────────────────────────
app = Flask(__name__)
CORS(app)

# ── Load Assets at Startup ────────────────────────────────────────────────────
print("⏳ Loading models and data...")

scaler_X = joblib.load(os.path.join(BASE, 'scaler_X.pkl'))
scaler_y = joblib.load(os.path.join(BASE, 'scaler_y.pkl'))

model_baseline = LSTMModel()
model_baseline.load_state_dict(torch.load(os.path.join(BASE, 'lstm_baseline.pth'), map_location='cpu'))
model_baseline.eval()

model_pinn = LSTMModel()
model_pinn.load_state_dict(torch.load(os.path.join(BASE, 'pinn_lstm.pth'), map_location='cpu'))
model_pinn.eval()

df = pd.read_csv(os.path.join(BASE, 'donnees_omni_propres.csv'), index_col='Date', parse_dates=True)

with open(os.path.join(BASE, 'resultats_baseline.json')) as f:
    results_baseline = json.load(f)
with open(os.path.join(BASE, 'resultats_pinn.json')) as f:
    results_pinn = json.load(f)

print("✅ All models loaded and ready!")

# ── Helpers ───────────────────────────────────────────────────────────────────
def classify_storm(dst):
    if dst > -30:
        return {'label': 'Quiet',          'color': '#00ff88', 'severity': 0, 'icon': '🟢'}
    elif dst > -50:
        return {'label': 'Minor Storm',    'color': '#ffd60a', 'severity': 1, 'icon': '🟡'}
    elif dst > -100:
        return {'label': 'Moderate Storm', 'color': '#ff9800', 'severity': 2, 'icon': '🟠'}
    elif dst > -200:
        return {'label': 'Intense Storm',  'color': '#f44336', 'severity': 3, 'icon': '🔴'}
    else:
        return {'label': 'Extreme Storm',  'color': '#9c27b0', 'severity': 4, 'icon': '🟣'}

# ── Routes ────────────────────────────────────────────────────────────────────
@app.route('/api/health')
def health():
    return jsonify({'status': 'ok', 'data_rows': len(df), 'models': ['lstm_baseline', 'pinn_lstm']})

@app.route('/api/predict', methods=['POST'])
def predict():
    data = request.get_json()
    try:
        bz       = float(data['bz'])
        density  = float(data['density'])
        speed    = float(data['speed'])
        pressure = float(data['pressure'])
    except (KeyError, ValueError) as e:
        return jsonify({'error': str(e)}), 400

    # Use last 23 hours from CSV as temporal context + current input as 24th step
    last_23  = df[['Bz', 'Densite', 'Vitesse', 'Pression']].values[-23:]
    current  = np.array([[bz, density, speed, pressure]])
    sequence = np.vstack([last_23, current])          # (24, 4)

    seq_norm = scaler_X.transform(sequence)
    tensor   = torch.FloatTensor(seq_norm).unsqueeze(0)  # (1, 24, 4)

    with torch.no_grad():
        dst_b = float(scaler_y.inverse_transform(model_baseline(tensor).numpy())[0][0])
        dst_p = float(scaler_y.inverse_transform(model_pinn(tensor).numpy())[0][0])

    return jsonify({
        'dst_baseline':    round(dst_b, 1),
        'dst_pinn':        round(dst_p, 1),
        'storm_baseline':  classify_storm(dst_b),
        'storm_pinn':      classify_storm(dst_p),
        'input': {'bz': bz, 'density': density, 'speed': speed, 'pressure': pressure}
    })

@app.route('/api/results')
def get_results():
    return jsonify({
        'baseline': {
            'name': 'LSTM Baseline',
            'rmse': round(results_baseline['RMSE'], 2),
            'mae':  round(results_baseline['MAE'], 2),
            'corr': round(results_baseline['Corrélation'], 4),
        },
        'pinn': {
            'name': 'PINN-LSTM',
            'rmse': round(results_pinn['RMSE'], 2),
            'mae':  round(results_pinn['MAE'], 2),
            'corr': round(results_pinn['Corrélation'], 4),
        },
        'improvement': {
            'rmse': round(results_baseline['RMSE'] - results_pinn['RMSE'], 2),
            'mae':  round(results_baseline['MAE']  - results_pinn['MAE'],  2),
            'corr': round(results_pinn['Corrélation'] - results_baseline['Corrélation'], 4),
        },
        'storm_performance': {
            'rmse_baseline': 58.10,
            'rmse_pinn':     48.89,
            'mae_baseline':  51.09,
            'mae_pinn':      40.73,
        }
    })

@app.route('/api/storm-stats')
def storm_stats():
    dst = df['Dst']
    return jsonify({
        'calm':     int((dst > -50).sum()),
        'light':    int(((dst <= -50)  & (dst > -100)).sum()),
        'moderate': int(((dst <= -100) & (dst > -200)).sum()),
        'intense':  int(((dst <= -200) & (dst > -350)).sum()),
        'extreme':  int((dst <= -350).sum()),
        'total':    len(df),
        'min_dst':  float(dst.min()),
        'max_dst':  float(dst.max()),
        'mean_dst': round(float(dst.mean()), 2),
    })

def _fetch_json(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'SpaceWeatherMonitor/1.0'})
    with urllib.request.urlopen(req, timeout=10) as r:
        return json.loads(r.read().decode())

def _pf(v):
    """Parse float, return None if missing/fill value."""
    try:
        f = float(v)
        return None if (f >= 9999 or f <= -9999) else f
    except (TypeError, ValueError):
        return None


@app.route('/api/live-solar-wind')
def live_solar_wind():
    """
    Proxy NOAA SWPC real-time solar wind — DSCOVR/ACE RTSW 1-minute data.
    Avoids browser CORS restrictions by fetching server-side.
    """
    # RTSW = Real-Time Solar Wind (current NOAA product as of 2024+)
    MAG_URL    = 'https://services.swpc.noaa.gov/json/rtsw/rtsw_mag_1m.json'
    PLASMA_URL = 'https://services.swpc.noaa.gov/json/rtsw/rtsw_wind_1m.json'

    try:
        mag_data    = _fetch_json(MAG_URL)
        plasma_data = _fetch_json(PLASMA_URL)

        # Find most recent valid entry (active source, real values)
        mag = next(
            (r for r in reversed(mag_data)
             if _pf(r.get('bz_gsm')) is not None),
            None
        )
        plasma = next(
            (r for r in reversed(plasma_data)
             if _pf(r.get('proton_speed')) is not None and _pf(r.get('proton_density')) is not None),
            None
        )

        if not mag or not plasma:
            return jsonify({'error': 'No valid RTSW data found', 'live': False}), 503

        bz      = _pf(mag.get('bz_gsm'))
        by      = _pf(mag.get('by_gsm'))
        bt      = _pf(mag.get('bt'))
        density = _pf(plasma.get('proton_density'))
        speed   = _pf(plasma.get('proton_speed'))
        pressure = round(1.67e-6 * density * speed**2, 3) if density and speed else None

        return jsonify({
            'bz':        bz,
            'by':        by,
            'bt':        bt,
            'density':   density,
            'speed':     speed,
            'pressure':  pressure,
            'timestamp': mag.get('time_tag'),
            'source':    f"NOAA RTSW — {mag.get('source', 'DSCOVR')} L1",
            'live':      True,
        })

    except Exception as e:
        return jsonify({'error': str(e), 'live': False}), 503


@app.route('/api/dst-history')
def dst_history():
    """
    Return recent Dst values.
    Tries NOAA SWPC first; falls back to the last N hours of the loaded OMNI CSV.
    """
    limit = min(int(request.args.get('limit', 120)), 720)

    # 1. Try NOAA SWPC real-time Dst
    for url in [
        'https://services.swpc.noaa.gov/json/dst_all.json',
        'https://services.swpc.noaa.gov/products/kyoto-dst.json',
    ]:
        try:
            data = _fetch_json(url)
            rows = []
            for d in data[-limit:]:
                if isinstance(d, dict):
                    t = d.get('time_tag') or d.get('time')
                    v = d.get('dst') or d.get('Dst')
                else:
                    t, v = str(d[0]), d[1] if len(d) > 1 else None
                if v is not None:
                    rows.append({'time': t, 'dst': float(v)})
            if rows:
                return jsonify(rows)
        except Exception:
            continue

    # 2. Fallback: last N rows from the OMNI CSV already loaded in memory
    recent = df['Dst'].tail(limit).reset_index()
    recent['Date'] = recent['Date'].dt.strftime('%Y-%m-%dT%H:%M:%S')
    rows = [{'time': r['Date'], 'dst': float(r['Dst'])} for _, r in recent.iterrows()]
    return jsonify(rows)


@app.route('/api/recent-data')
def recent_data():
    hours = min(int(request.args.get('hours', 720)), 8760)
    recent = df[['Bz', 'Dst']].tail(hours).copy()
    recent = recent.reset_index()
    recent['Date'] = recent['Date'].dt.strftime('%Y-%m-%dT%H:%M:%S')
    return jsonify(recent.rename(columns={'Bz': 'bz', 'Dst': 'dst'}).to_dict(orient='records'))

# ── Email Alert Routes ────────────────────────────────────────────────────────

ALERT_ACTIONS = {
    'sat':   ['Place non-critical satellites in safe mode', 'Suspend orbit maneuvers', 'Enable anomaly watchdog monitoring'],
    'grid':  ['Implement load shedding protocols', 'Place high-risk transformers in protective mode', 'Monitor neutral current on key transmission lines'],
    'gps':   ['Issue NOTAM for GPS signal degradation', 'Switch to backup navigation systems', 'Increase position error margins in flight management systems'],
    'radio': ['Issue HF propagation warning to aviation', 'Switch polar routes to VHF/UHF backup comms', 'Alert maritime HF operators of blackout risk'],
    'iss':   ['Increase ISS orbital altitude if feasible', 'Elevate EVA radiation risk assessment', 'Monitor cumulative crew dose rates'],
}

@app.route('/api/smtp-status')
def smtp_status():
    configured = bool(os.environ.get('SMTP_USER')) and bool(os.environ.get('SMTP_PASS'))
    return jsonify({'configured': configured, 'user': os.environ.get('SMTP_USER', '')})

@app.route('/api/send-alert', methods=['POST'])
def send_alert():
    data      = request.get_json()
    email     = data.get('email', '').strip()
    sys_id    = data.get('sys_id', 'sat')
    sys_label = data.get('sys_label', 'Alert Recipient')
    dst       = data.get('dst', 0)
    label     = data.get('label', 'Storm Alert')
    sev       = data.get('sev', 0)
    bz        = data.get('bz', '—')
    speed     = data.get('speed', '—')

    if not email:
        return jsonify({'error': 'No recipient email provided'}), 400

    smtp_host = os.environ.get('SMTP_HOST', 'smtp.gmail.com')
    smtp_port = int(os.environ.get('SMTP_PORT', 587))
    smtp_user = os.environ.get('SMTP_USER', '')
    smtp_pass = os.environ.get('SMTP_PASS', '')

    if not smtp_user or not smtp_pass:
        return jsonify({
            'error': 'SMTP not configured',
            'hint': 'Set SMTP_USER and SMTP_PASS environment variables (use a Gmail App Password)'
        }), 503

    severity_label = ['Quiet', 'Minor Storm', 'Moderate Storm', 'Intense Storm', 'Extreme Storm'][min(sev, 4)]
    actions = '\n'.join(f'  • {a}' for a in ALERT_ACTIONS.get(sys_id, []))
    now     = datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')
    border  = '─' * 54

    body = f"""STORM WATCH — PINN-LSTM Geomagnetic Forecasting System
{border}

  ALERT TYPE:    {severity_label}
  PREDICTED DST: {dst} nT  (T+1 hour from now)
  THRESHOLD:     exceeded for {sys_label}
  ISSUED AT:     {now} UTC

{border}
  RECOMMENDED ACTIONS FOR {sys_label.upper()}

{actions}

{border}
  INPUT CONDITIONS  (NOAA SWPC · ACE/DSCOVR L1)

  BZ (IMF):  {bz} nT
  SW Speed:  {speed} km/s

{border}
  Model  : PINN-LSTM v2  |  RMSE 8.91 nT  |  r = 0.812
  Source : NOAA SWPC RTSW  ·  ACE / DSCOVR  L1 Point
  System : Storm Watch — Physics-Informed Geomagnetic Forecasting
{border}

This is an automated alert from the Storm Watch forecasting system.
"""

    subject = f'[STORM WATCH] {severity_label} — Predicted Dst {dst} nT · {sys_label}'

    msg = MIMEMultipart()
    msg['From']    = smtp_user
    msg['To']      = email
    msg['Subject'] = subject
    msg.attach(MIMEText(body, 'plain'))

    try:
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.ehlo()
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.send_message(msg)
        return jsonify({'ok': True, 'sent_to': email, 'time': datetime.utcnow().isoformat()})
    except smtplib.SMTPAuthenticationError:
        return jsonify({'error': 'SMTP authentication failed — check SMTP_USER / SMTP_PASS'}), 500
    except Exception as e:
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    app.run(debug=True, port=5000)
