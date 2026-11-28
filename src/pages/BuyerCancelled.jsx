import { useEffect, useState } from 'react'
import { prettyDate } from '../data'
import { fetchBuyerCancelled } from '../trader/traderApi'
import './BrokerExtra.css'

// =============================================================================
// Cancelled tokens (buyer, website) — same as the app's Buyer → Cancelled Tokens:
//   Lots I won in the auction that did NOT come to me:
//     • farmer refused the rate → token cancelled
//     • farmer refused the rate → auctioned again
//     • token deleted by the Mandi Admin
//   ‹ day › (today by default) · From–To range · All · search
// =============================================================================

const TEXT = {
  en: {
    title: 'Cancelled Tokens',
    back: '← Dashboard',
    today: 'Today',
    all: 'All',
    range: 'From – To',
    from: 'From',
    to: 'To',
    allDates: 'All dates',
    search: 'Token, farmer, crop or broker',
    none: 'No cancelled tokens',
    nothing: 'Nothing found',
    deleted: 'Deleted by mandi',
    reauction: 'Farmer refused — auctioned again',
    cancelled: 'Farmer refused — token cancelled',
    broker: 'Broker',
    reason: 'Reason',
    by: 'By',
    admin: 'Mandi Admin',
    brokerBy: 'Broker',
    wait: 'Please wait…',
    load: 'Could not load. Please try again',
  },
  hi: {
    title: 'रद्द टोकन',
    back: '← डैशबोर्ड',
    today: 'आज',
    all: 'सभी',
    range: 'से – तक',
    from: 'से',
    to: 'तक',
    allDates: 'सभी तारीख',
    search: 'टोकन, किसान, फसल या दलाल',
    none: 'कोई रद्द टोकन नहीं',
    nothing: 'कुछ नहीं मिला',
    deleted: 'मंडी ने टोकन हटाया',
    reauction: 'किसान ने भाव मना किया — फिर से लिलाव',
    cancelled: 'किसान ने भाव मना किया — टोकन रद्द',
    broker: 'दलाल',
    reason: 'कारण',
    by: 'किसने',
    admin: 'मंडी एडमिन',
    brokerBy: 'दलाल',
    wait: 'कृपया रुकें…',
    load: 'नहीं खुला। फिर से कोशिश करें',
  },
  mr: {
    title: 'रद्द टोकन',
    back: '← डॅशबोर्ड',
    today: 'आज',
    all: 'सर्व',
    range: 'पासून – पर्यंत',
    from: 'पासून',
    to: 'पर्यंत',
    allDates: 'सर्व तारखा',
    search: 'टोकन, शेतकरी, पीक किंवा अडत्या',
    none: 'रद्द टोकन नाही',
    nothing: 'काहीही सापडले नाही',
    deleted: 'मंडीने टोकन काढला',
    reauction: 'शेतकऱ्याने भाव नाकारला — पुन्हा लिलाव',
    cancelled: 'शेतकऱ्याने भाव नाकारला — टोकन रद्द',
    broker: 'अडत्या',
    reason: 'कारण',
    by: 'कोणी',
    admin: 'मंडी ॲडमिन',
    brokerBy: 'अडत्या',
    wait: 'कृपया थांबा…',
    load: 'उघडले नाही. पुन्हा प्रयत्न करा',
  },
}

const pad = (v) => String(v).padStart(2, '0')
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const addDays = (s, k) => {
  const [y, m, d] = String(s).split('-').map(Number)
  const x = new Date(y, m - 1, d)
  x.setDate(x.getDate() + k)
  return ymd(x)
}
const dmy = (s) => {
  const t = String(s || '')
  return t.length < 10 ? t : `${t.slice(8, 10)}/${t.slice(5, 7)}/${t.slice(0, 4)}`
}

export default function BuyerCancelled({ lang, acc, onBack, onExpired }) {
  const T = TEXT[lang] || TEXT.en
  const today = ymd(new Date())
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(today)
  const [allDates, setAllDates] = useState(false)
  const [showRange, setShowRange] = useState(false)
  const [rows, setRows] = useState([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const oneDay = from === to

  useEffect(() => {
    let alive = true
    setLoading(true)
    setMsg('')
    fetchBuyerCancelled(acc.token, allDates ? null : from, allDates ? null : to)
      .then((d) => alive && setRows(Array.isArray(d) ? d : []))
      .catch((e) => {
        if (!alive) return
        if (e?.message === 'SESSION_EXPIRED') onExpired()
        else setMsg(T.load)
      })
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acc.token, from, to, allDates])

  const s = q.trim().toLowerCase()
  const shown = !s
    ? rows
    : rows.filter((r) =>
        [r.token_number, r.farmer_name, r.commodity_name, r.broker_name, r.reason].map((x) => String(x ?? '').toLowerCase()).join(' ').includes(s),
      )
  const day = (k) => {
    const d = addDays(from, k)
    if (d > today) return
    setFrom(d)
    setTo(d)
  }
  const label = allDates
    ? T.allDates
    : oneDay
      ? `${from === today ? T.today + ' · ' : ''}${prettyDate(from, lang)}`
      : `${prettyDate(from, lang)} – ${prettyDate(to, lang)}`

  return (
    <div className="bp-card">
      <div className="bp-top">
        <div>
          <div className="bp-muted">{acc.name}</div>
          <h1 className="bp-name">❌ {T.title}</h1>
        </div>
        <button type="button" className="bp-btn bp-btn-outline" onClick={onBack}>
          {T.back}
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <div className="bx-date" style={{ flex: 1 }}>
          <button type="button" aria-label="Previous day" disabled={allDates || !oneDay} onClick={() => day(-1)}>
            ‹
          </button>
          <label onClick={() => setShowRange((v) => !v)} style={{ cursor: 'pointer' }}>
            <span>{label}</span>
          </label>
          <button type="button" aria-label="Next day" disabled={allDates || !oneDay || from >= today} onClick={() => day(1)}>
            ›
          </button>
        </div>
        <button
          type="button"
          className={'bp-btn' + (allDates ? '' : ' bp-btn-outline')}
          onClick={() => {
            setAllDates((v) => !v)
            if (allDates) {
              setFrom(today)
              setTo(today)
            }
          }}
        >
          {T.all}
        </button>
      </div>

      {showRange && !allDates && (
        <div className="tb-dates ex-two" style={{ marginTop: 8 }}>
          <label>
            <span>{T.from}</span>
            <input type="date" className="bp-input" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} />
          </label>
          <label>
            <span>{T.to}</span>
            <input type="date" className="bp-input" value={to} min={from} max={today} onChange={(e) => e.target.value && setTo(e.target.value)} />
          </label>
        </div>
      )}

      <input className="bp-input" style={{ margin: '10px 0' }} placeholder={T.search} value={q} onChange={(e) => setQ(e.target.value)} />

      {msg && <div className="bp-error">{msg}</div>}
      {loading ? (
        <div className="bp-empty">{T.wait}</div>
      ) : shown.length === 0 ? (
        <div className="bp-empty">{s ? T.nothing : T.none}</div>
      ) : (
        <div className="bp-list">
          {shown.map((r, i) => {
            const deleted = r.kind === 'deleted'
            const again = !deleted && r.mode === 'reauction'
            const color = again ? '#b45309' : '#b91c1c'
            const status = deleted ? T.deleted : again ? T.reauction : T.cancelled
            const by = String(r.cancelled_by || '')
            const extra = [
              String(r.reason || '').trim() ? `${T.reason}: ${String(r.reason).trim()}` : '',
              by ? `${T.by}: ${by === 'admin' ? T.admin : by === 'broker' ? T.brokerBy : by}` : '',
              String(r.cancelled_at || '').length >= 10 ? dmy(r.cancelled_at) : '',
            ].filter(Boolean)
            return (
              <div key={`${r.token_number}-${i}`} style={{ border: `1.5px solid ${color}66`, borderRadius: 16, padding: 14, background: '#fff' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div
                    style={{
                      minWidth: 52,
                      height: 52,
                      borderRadius: 15,
                      display: 'grid',
                      placeItems: 'center',
                      background: `${color}1f`,
                      color,
                      fontWeight: 900,
                      fontSize: 16,
                    }}
                  >
                    #{r.token_number ?? '-'}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ fontSize: 16 }}>{r.farmer_name || '-'}</b>
                    <div className="bp-muted bp-small">
                      {r.commodity_name || '-'} · {dmy(r.token_date)}
                    </div>
                    <div className="bp-muted bp-small">
                      {T.broker}: {r.broker_name || '-'}
                    </div>
                  </div>
                  {r.rate_per_quintal != null && (
                    <div style={{ textAlign: 'right' }}>
                      <b style={{ fontSize: 17 }}>₹{Math.round(Number(r.rate_per_quintal) || 0)}</b>
                      <div className="bp-muted bp-small">/qtl</div>
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                  <span style={{ background: `${color}1f`, color, border: `1px solid ${color}59`, borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 800 }}>
                    {status}
                  </span>
                  {String(r.quality_mark || '').trim() && (
                    <span style={{ background: '#4f46e51f', color: '#4f46e5', borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 800 }}>
                      Mark {r.quality_mark}
                    </span>
                  )}
                </div>
                {extra.length > 0 && <div className="bp-muted bp-small" style={{ marginTop: 8 }}>{extra.join('  ·  ')}</div>}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}