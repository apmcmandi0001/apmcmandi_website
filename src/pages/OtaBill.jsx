import { useEffect, useState } from 'react'
import { prettyDate, supabase } from '../data'
import { fetchBuyerDashboard } from '../trader/traderApi'
import { otaBlocks, printOtaBill } from '../trader/otaBillPrint'
import './BrokerExtra.css'

// =============================================================================
// ओटा बिल / Ota Bill (website) — same as the app's Buyer → Reports → Ota Bill:
//   ‹ day › · one day's purchases of this buyer, commodity-wise
//   (one block per crop, lines by Ota No.: Ota · Broker · qtl · Rate, crop total)
//   Only weighed lots (they have the Ota No. and real weight). Cancelled are left out.
//   Broker = the broker who bills me (the receiving broker when transferred).
//   View / Print → A5 standing print window ("Save as PDF" also works)
//   Nov 2026: + Bags (नग) and Chungad (kg) of each lot, from the weight slip
//   (buyer_web_ota_extra — web_ota_bags_chungad.sql). If that call fails the
//   bill still opens, only those two columns stay empty.
// =============================================================================

const TEXT = {
  en: {
    title: 'Ota Bill',
    back: '← Dashboard',
    today: 'Today',
    ota: 'Ota',
    broker: 'Broker',
    rate: 'Rate',
    bags: 'Bags',
    chungad: 'Chungad',
    total: 'Total',
    avg: 'avg',
    allCrops: 'All crops',
    lots: 'lots',
    none: 'No purchases on this day',
    waiting: 'Weighing pending ({n} tokens)',
    notIn: '{n} tokens not weighed yet — not included',
    print: 'View / Print Ota Bill',
    popup: 'Allow pop-ups for this website to print',
    wait: 'Please wait…',
    load: 'Could not load. Please try again',
  },
  hi: {
    title: 'ओटा बिल',
    back: '← डैशबोर्ड',
    today: 'आज',
    ota: 'ओटा',
    broker: 'दलाल',
    rate: 'भाव',
    bags: 'नग',
    chungad: 'चुंगड',
    total: 'कुल',
    avg: 'औसत',
    allCrops: 'सब फसल',
    lots: 'लॉट',
    none: 'इस दिन कोई खरीद नहीं',
    waiting: 'अभी तोलाई बाकी है ({n} टोकन)',
    notIn: '{n} टोकन की तोलाई बाकी, वे इसमें नहीं',
    print: 'ओटा बिल देखें / प्रिंट',
    popup: 'प्रिंट के लिए इस वेबसाइट के पॉप-अप चालू करें',
    wait: 'कृपया रुकें…',
    load: 'नहीं खुला। फिर से कोशिश करें',
  },
  mr: {
    title: 'ओटा बिल',
    back: '← डॅशबोर्ड',
    today: 'आज',
    ota: 'ओटा',
    broker: 'अडत्या',
    rate: 'भाव',
    bags: 'नग',
    chungad: 'चुंगड',
    total: 'एकूण',
    avg: 'सरासरी',
    allCrops: 'सर्व पिके',
    lots: 'लॉट',
    none: 'या दिवशी खरेदी नाही',
    waiting: 'अजून तोलाई बाकी आहे ({n} टोकन)',
    notIn: '{n} टोकनची तोलाई बाकी, ते यात नाहीत',
    print: 'ओटा बिल पहा / प्रिंट',
    popup: 'प्रिंटसाठी या वेबसाइटचे पॉप-अप चालू करा',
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
  const [y, m, d] = String(s).split('-')
  return `${d}/${m}/${y}`
}
const num = (v) => Number(v) || 0
const rate = (r) => (num(r) === Math.round(num(r)) ? String(Math.round(num(r))) : num(r).toFixed(2))
const kg = (v) => (v == null || v === '' ? '-' : num(v) === Math.round(num(v)) ? String(Math.round(num(v))) : num(v).toFixed(2))

/** token_id → { bags, chungad } for the day (empty map if the call fails) */
async function loadBagsChungad(token, day) {
  try {
    if (!supabase) return {}
    const { data, error } = await supabase.rpc('buyer_web_ota_extra', { p_token: token, p_date: day })
    if (error || !data?.ok) return {}
    const map = {}
    for (const x of data.lots || []) map[x.token_id] = { bags: x.bags, chungad: x.chungad }
    return map
  } catch {
    return {}
  }
}

export default function OtaBill({ lang, acc, onBack, onExpired }) {
  const T = TEXT[lang] || TEXT.en
  const today = ymd(new Date())
  const [day, setDay] = useState(today)
  const [lines, setLines] = useState([])
  const [waiting, setWaiting] = useState(0)
  const [buyer, setBuyer] = useState(acc.name || '')
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    let alive = true
    setLoading(true)
    setMsg('')
    Promise.all([fetchBuyerDashboard(acc.token, day, day), loadBagsChungad(acc.token, day)])
      .then(([d, extra]) => {
        if (!alive) return
        if (!d?.ok) return setMsg(T.load)
        if (d.me) setBuyer(d.me)
        const lots = (d.lots || []).filter(
          (l) => String(l.token_date).slice(0, 10) === day && !['cancelled', 'expired'].includes(String(l.token_status || '')),
        )
        const weighed = lots.filter((l) => l.actual_quintal != null)
        const out = weighed.map((l) => {
          const x = extra[l.token_id] || {}
          return {
            ota: l.ota_no ?? null,
            crop: l.commodity_name || '-',
            broker: l.broker_name || '-',
            bags: x.bags ?? l.number_of_bags ?? null,
            chungad: x.chungad ?? null,
            qtl: num(l.actual_quintal),
            rate: num(l.rate_per_quintal),
          }
        })
        // by Ota No. (no Ota No. at the end)
        out.sort((x, y) => (x.ota == null ? 1 : 0) - (y.ota == null ? 1 : 0) || num(x.ota) - num(y.ota))
        setLines(out)
        setWaiting(lots.length - weighed.length)
      })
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
  }, [acc.token, day])

  const blocks = otaBlocks(lines)
  const totalQ = lines.reduce((s, l) => s + l.qtl, 0)
  const grid = { display: 'grid', gridTemplateColumns: '40px 1fr 40px 54px 62px 52px', gap: 6, padding: '7px 10px', alignItems: 'center' }
  const right = { textAlign: 'right' }

  return (
    <div className="bp-card">
      <div className="bp-top">
        <div>
          <div className="bp-muted">{acc.name}</div>
          <h1 className="bp-name">📋 {T.title}</h1>
        </div>
        <button type="button" className="bp-btn bp-btn-outline" onClick={onBack}>
          {T.back}
        </button>
      </div>

      <div className="bx-date">
        <button type="button" aria-label="Previous day" onClick={() => setDay(addDays(day, -1))}>
          ‹
        </button>
        <label>
          <span>{day === today ? `${T.today} · ${prettyDate(day, lang)}` : prettyDate(day, lang)}</span>
          <input type="date" value={day} max={today} onChange={(e) => e.target.value && setDay(e.target.value)} />
        </label>
        <button type="button" aria-label="Next day" disabled={day >= today} onClick={() => setDay(addDays(day, 1))}>
          ›
        </button>
      </div>

      {msg && <div className="bp-error">{msg}</div>}

      {loading ? (
        <div className="bp-empty">{T.wait}</div>
      ) : lines.length === 0 ? (
        <div className="bp-empty">{waiting > 0 ? T.waiting.replace('{n}', waiting) : T.none}</div>
      ) : (
        <>
          {blocks.map((b) => (
            <div key={b.crop} style={{ border: '1px solid var(--bp-line, #dbe7ea)', borderRadius: 14, overflow: 'hidden', margin: '12px 0' }}>
              <div style={{ background: 'var(--bp-soft, #ecfeff)', padding: '10px 12px 4px', fontWeight: 900, fontSize: 16, color: 'var(--bp-brand, #0e7490)' }}>
                {String(b.crop).toUpperCase()}
              </div>
              <div className="bp-muted" style={{ ...grid, background: 'var(--bp-soft, #ecfeff)', fontSize: 12.5, fontWeight: 800 }}>
                <span>{T.ota}</span>
                <span>{T.broker}</span>
                <span style={right}>{T.bags}</span>
                <span style={right}>{T.chungad}</span>
                <span style={right}>qtl</span>
                <span style={right}>{T.rate}</span>
              </div>
              {b.lines.map((l, i) => (
                <div key={i} style={{ ...grid, borderTop: '1px solid var(--bp-line, #e5eef0)', fontSize: 14 }}>
                  <span>{l.ota ?? '-'}</span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.broker}</span>
                  <span style={right}>{kg(l.bags)}</span>
                  <span style={right}>{kg(l.chungad)}</span>
                  <span style={right}>{l.qtl.toFixed(2)}</span>
                  <span style={right}>{rate(l.rate)}</span>
                </div>
              ))}
              <div style={{ ...grid, borderTop: '1.5px solid var(--bp-line, #cfdfe3)', fontSize: 14, fontWeight: 900 }}>
                <span />
                <span>
                  {T.total} ({b.lines.length}) · {T.avg}
                </span>
                <span style={right}>{kg(b.bags)}</span>
                <span style={right}>{kg(b.chungad)}</span>
                <span style={right}>{b.qtl.toFixed(2)}</span>
                <span style={right}>{rate(Math.round(b.avg))}</span>
              </div>
            </div>
          ))}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'var(--bp-brand, #0e7490)',
              color: '#fff',
              borderRadius: 14,
              padding: '12px 14px',
              fontWeight: 800,
            }}
          >
            <span>
              {T.allCrops} · {lines.length} {T.lots}
            </span>
            <b style={{ fontSize: 17 }}>{totalQ.toFixed(2)} qtl</b>
          </div>

          {waiting > 0 && <div className="bp-muted bp-small" style={{ marginTop: 8 }}>{T.notIn.replace('{n}', waiting)}</div>}

          <div className="fb-actions pb-one" style={{ marginTop: 14 }}>
            <button
              type="button"
              className="bp-btn"
              onClick={() => printOtaBill({ mandi: acc.mandi_name || '', buyer, date: dmy(day), lines }) || alert(T.popup)}
            >
              🖨 {T.print}
            </button>
          </div>
        </>
      )}
    </div>
  )
}