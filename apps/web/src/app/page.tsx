"use client"
import { useState, useEffect, useRef } from 'react'

const API = 'http://localhost:8004'

const defaultTx = {
  amount: 250.0, merchant_cat: 'Retail', merchant_id_hash: 'M_0042', card_id_hash: 'C_1001',
  city: 'NY', country: 'US', device_type: 'Mobile', channel: 'Online',
  hour: 14, dayofweek: 2, prev_24h_tx_count_card: 5.0, prev_24h_amt_card: 800.0,
  prev_1h_tx_count_card: 1.0, velocity_amt_1h: 250.0, is_international: false, is_night: false,
}

const sampleTxs = [
  { label: '🔴 Suspicious', amount: 3500, merchant_cat: 'Travel', merchant_id_hash: 'M_9999', card_id_hash: 'C_2222', city: 'NY', country: 'UK', device_type: 'Mobile', channel: 'Online', hour: 2, dayofweek: 6, prev_24h_tx_count_card: 18, prev_24h_amt_card: 7000, prev_1h_tx_count_card: 4, velocity_amt_1h: 4000, is_international: true, is_night: true },
  { label: '🟡 Moderate', amount: 800, merchant_cat: 'Digital', merchant_id_hash: 'M_4411', card_id_hash: 'C_3333', city: 'CHI', country: 'US', device_type: 'Desktop', channel: 'Online', hour: 11, dayofweek: 3, prev_24h_tx_count_card: 8, prev_24h_amt_card: 2000, prev_1h_tx_count_card: 2, velocity_amt_1h: 900, is_international: false, is_night: false },
  { label: '🟢 Legitimate', amount: 35, merchant_cat: 'Groceries', merchant_id_hash: 'M_0011', card_id_hash: 'C_4444', city: 'SF', country: 'US', device_type: 'Desktop', channel: 'InStore', hour: 10, dayofweek: 1, prev_24h_tx_count_card: 2, prev_24h_amt_card: 120, prev_1h_tx_count_card: 0, velocity_amt_1h: 0, is_international: false, is_night: false },
]

type TxResult = { prob: number; decision: string; tx: any; ts: string }

function ProbBar({ prob, decision }: { prob: number; decision: string }) {
  const color = prob >= 0.5 ? '#ef4444' : prob >= 0.25 ? '#f59e0b' : '#10b981'
  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ background: '#22263a', borderRadius: 999, height: 10, overflow: 'hidden' }}>
        <div style={{ width: `${prob * 100}%`, background: `linear-gradient(90deg, ${color}88, ${color})`, height: '100%', borderRadius: 999, transition: 'width 0.6s ease' }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 12, color: '#64748b' }}>
        <span>{Math.round(prob * 100)}% fraud probability</span>
        <span style={{ color, fontWeight: 700 }}>{decision}</span>
      </div>
    </div>
  )
}

export default function FraudApp() {
  const [form, setForm] = useState<any>(defaultTx)
  const [result, setResult] = useState<TxResult | null>(null)
  const [feed, setFeed] = useState<TxResult[]>([])
  const [loading, setLoading] = useState(false)
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState('')
  const streamRef = useRef(false)

  const stats = {
    total: feed.length,
    flagged: feed.filter(f => f.decision === 'REVIEW').length,
    avgProb: feed.length ? (feed.reduce((a, b) => a + b.prob, 0) / feed.length * 100).toFixed(1) : '—',
  }

  function handle(k: string, v: any) { setForm((p: any) => ({ ...p, [k]: v })) }

  async function scoreSingle() {
    setLoading(true); setError('')
    try {
      const r = await fetch(`${API}/stream`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      const d = await r.json()
      const entry = { ...d, tx: { ...form }, ts: new Date().toLocaleTimeString() }
      setResult(entry)
      setFeed(f => [entry, ...f.slice(0, 49)])
    } catch { setError('Cannot reach backend. Start FastAPI on port 8000.') }
    setLoading(false)
  }

  async function startStream() {
    if (streamRef.current) { streamRef.current = false; setStreaming(false); return }
    streamRef.current = true; setStreaming(true); setError('')
    while (streamRef.current) {
      const tx = { ...sampleTxs[Math.floor(Math.random() * sampleTxs.length)], amount: Math.random() * 2000 + 10, hour: Math.floor(Math.random() * 24) }
      const { label, ...rest } = tx as any
      try {
        const r = await fetch(`${API}/stream`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rest) })
        const d = await r.json()
        setFeed(f => [{ ...d, tx: rest, ts: new Date().toLocaleTimeString() }, ...f.slice(0, 49)])
      } catch { streamRef.current = false; setStreaming(false); break }
      await new Promise(res => setTimeout(res, 1200))
    }
  }

  function loadSample(s: any) { const { label, ...rest } = s; setForm(rest) }

  const decColor = result?.decision === 'REVIEW' ? '#ef4444' : '#10b981'

  return (
    <div style={{ minHeight: '100vh', background: '#0f1117', color: '#e2e8f0', fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg, #1a1d27, #22263a)', borderBottom: '1px solid #2e3247', padding: '18px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 22, fontWeight: 800, background: 'linear-gradient(90deg, #ef4444, #f59e0b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>FraudShield AI</div>
          <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>Real-Time Transaction Fraud Detection</div>
        </div>
        <div style={{ display: 'flex', gap: 24 }}>
          {[{ l: 'Total Scored', v: stats.total, c: '#6366f1' }, { l: 'Flagged', v: stats.flagged, c: '#ef4444' }, { l: 'Avg Prob', v: `${stats.avgProb}%`, c: '#f59e0b' }].map(s => (
            <div key={s.l} style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: s.c }}>{s.v}</div>
              <div style={{ fontSize: 11, color: '#64748b' }}>{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: 1400, margin: '0 auto', padding: '28px 40px', display: 'grid', gridTemplateColumns: '1fr 420px', gap: 24 }}>
        {/* LEFT */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Quick Load */}
          <div style={{ display: 'flex', gap: 10 }}>
            {sampleTxs.map(s => (
              <button key={s.label} onClick={() => loadSample(s)} style={{ flex: 1, background: '#1a1d27', border: '1px solid #2e3247', borderRadius: 8, padding: '10px 12px', color: '#e2e8f0', fontSize: 13, cursor: 'pointer', fontWeight: 600 }}>
                {s.label}
              </button>
            ))}
          </div>

          {/* Transaction Form */}
          <div style={{ background: '#1a1d27', border: '1px solid #2e3247', borderRadius: 12, padding: 24 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#ef4444', marginBottom: 18, textTransform: 'uppercase', letterSpacing: 1 }}>💳 Transaction Details</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 6 }}>Amount ($)</label>
                <input type="number" value={form.amount} onChange={e => handle('amount', Number(e.target.value))}
                  style={{ width: '100%', background: '#22263a', border: '1px solid #2e3247', borderRadius: 8, padding: '10px 12px', color: '#e2e8f0', fontSize: 14, outline: 'none' }} />
              </div>
              {[
                { k: 'merchant_cat', l: 'Merchant Category', opts: ['Retail', 'Travel', 'Digital', 'Dining', 'Groceries'] },
                { k: 'device_type', l: 'Device Type', opts: ['Mobile', 'Desktop', 'Tablet'] },
                { k: 'channel', l: 'Channel', opts: ['Online', 'InStore'] },
                { k: 'city', l: 'City', opts: ['NY', 'SF', 'CHI', 'MIA', 'DAL'] },
                { k: 'country', l: 'Country', opts: ['US', 'CA', 'UK', 'IN', 'AU'] },
              ].map(f => (
                <div key={f.k}>
                  <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 6 }}>{f.l}</label>
                  <select value={form[f.k]} onChange={e => handle(f.k, e.target.value)}
                    style={{ width: '100%', background: '#22263a', border: '1px solid #2e3247', borderRadius: 8, padding: '10px 12px', color: '#e2e8f0', fontSize: 14, outline: 'none' }}>
                    {f.opts.map(o => <option key={o}>{o}</option>)}
                  </select>
                </div>
              ))}
              <div>
                <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 6 }}>Hour (0–23)</label>
                <input type="number" min={0} max={23} value={form.hour} onChange={e => handle('hour', Number(e.target.value))}
                  style={{ width: '100%', background: '#22263a', border: '1px solid #2e3247', borderRadius: 8, padding: '10px 12px', color: '#e2e8f0', fontSize: 14, outline: 'none' }} />
              </div>
              <div>
                <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 6 }}>Day of Week (0=Mon)</label>
                <input type="number" min={0} max={6} value={form.dayofweek} onChange={e => handle('dayofweek', Number(e.target.value))}
                  style={{ width: '100%', background: '#22263a', border: '1px solid #2e3247', borderRadius: 8, padding: '10px 12px', color: '#e2e8f0', fontSize: 14, outline: 'none' }} />
              </div>
            </div>
          </div>

          {/* Velocity */}
          <div style={{ background: '#1a1d27', border: '1px solid #2e3247', borderRadius: 12, padding: 24 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#f59e0b', marginBottom: 18, textTransform: 'uppercase', letterSpacing: 1 }}>⚡ Velocity Signals</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
              {[
                { k: 'prev_24h_tx_count_card', l: 'Txns (24h)' },
                { k: 'prev_24h_amt_card', l: 'Amount (24h $)' },
                { k: 'prev_1h_tx_count_card', l: 'Txns (1h)' },
                { k: 'velocity_amt_1h', l: 'Amount (1h $)' },
              ].map(f => (
                <div key={f.k}>
                  <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 6 }}>{f.l}</label>
                  <input type="number" value={form[f.k]} onChange={e => handle(f.k, Number(e.target.value))}
                    style={{ width: '100%', background: '#22263a', border: '1px solid #2e3247', borderRadius: 8, padding: '10px 12px', color: '#e2e8f0', fontSize: 14, outline: 'none' }} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 20, marginTop: 14 }}>
              {[['is_international', 'International Transaction'], ['is_night', 'Night Transaction (10pm–6am)']].map(([k, l]) => (
                <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#e2e8f0', cursor: 'pointer' }}>
                  <input type="checkbox" checked={form[k]} onChange={e => handle(k, e.target.checked)} style={{ width: 16, height: 16, accentColor: '#ef4444' }} /> {l}
                </label>
              ))}
            </div>
          </div>

          {/* Buttons */}
          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={scoreSingle} disabled={loading} style={{ flex: 2, background: 'linear-gradient(135deg, #ef4444, #dc2626)', color: 'white', border: 'none', borderRadius: 10, padding: '14px', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>
              {loading ? '⏳ Scoring...' : '🔍 Score Transaction'}
            </button>
            <button onClick={startStream} style={{ flex: 1, background: streaming ? '#22263a' : 'linear-gradient(135deg, #f59e0b, #d97706)', color: 'white', border: streaming ? '1px solid #f59e0b' : 'none', borderRadius: 10, padding: '14px', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>
              {streaming ? '⏹ Stop Stream' : '▶ Live Stream'}
            </button>
            <button onClick={() => { setFeed([]); setResult(null) }} style={{ background: '#22263a', color: '#64748b', border: '1px solid #2e3247', borderRadius: 10, padding: '14px 20px', cursor: 'pointer' }}>↺</button>
          </div>
          {error && <div style={{ background: '#ef444422', border: '1px solid #ef4444', borderRadius: 8, padding: 12, color: '#ef4444', fontSize: 14 }}>⚠️ {error}</div>}
        </div>

        {/* RIGHT */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Latest Result */}
          <div style={{ background: '#1a1d27', border: `1px solid ${result ? decColor + '66' : '#2e3247'}`, borderRadius: 12, padding: 24 }}>
            <div style={{ fontSize: 13, color: '#64748b', marginBottom: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>Latest Decision</div>
            {result ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontSize: 36, fontWeight: 900, color: decColor }}>{result.decision}</div>
                    <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>{result.tx.merchant_cat} • ${result.tx.amount.toFixed(2)}</div>
                  </div>
                  <div style={{ background: decColor + '22', border: `1px solid ${decColor}66`, borderRadius: 8, padding: '8px 14px', textAlign: 'center' }}>
                    <div style={{ fontSize: 22, fontWeight: 800, color: decColor }}>{Math.round(result.prob * 100)}%</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>Fraud Risk</div>
                  </div>
                </div>
                <ProbBar prob={result.prob} decision={result.decision} />
              </>
            ) : (
              <div style={{ height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', fontSize: 14 }}>
                Score a transaction to see result
              </div>
            )}
          </div>

          {/* Transaction Feed */}
          <div style={{ background: '#1a1d27', border: '1px solid #2e3247', borderRadius: 12, padding: 20, flex: 1, overflowY: 'auto', maxHeight: 520 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ fontSize: 13, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>Transaction Feed</div>
              {streaming && <span style={{ background: '#ef444422', color: '#ef4444', border: '1px solid #ef444466', borderRadius: 6, padding: '2px 10px', fontSize: 11, fontWeight: 700 }}>● LIVE</span>}
            </div>
            {feed.length === 0 ? (
              <div style={{ color: '#64748b', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>No transactions scored yet</div>
            ) : feed.map((f, i) => {
              const c = f.decision === 'REVIEW' ? '#ef4444' : '#10b981'
              return (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#22263a', borderRadius: 8, padding: '10px 12px', marginBottom: 8 }}>
                  <div>
                    <span style={{ fontSize: 13, color: '#e2e8f0', fontWeight: 500 }}>{f.tx.merchant_cat}</span>
                    <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>${f.tx.amount?.toFixed(0)} • {f.ts}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: c }}>{f.decision}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>{Math.round(f.prob * 100)}%</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
