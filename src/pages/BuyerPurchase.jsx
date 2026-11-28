import { useState } from 'react'
import { fetchBuyerPurchase } from '../trader/traderApi'
import { printPurchase } from '../trader/purchasePrint'
import './FarmerBill.css'

// =============================================================================
// Purchase Report (buyer, website) — same as the app's Buyer → Purchase Report:
//   From / To (today by default, quick 7 / 30 days) → "Make PDF" opens the
//   purchase register (crop → broker → rate, adat, bill amount) to print / save.
//   Every weighed token counts (billed or not). Transferred → the receiving broker.
// =============================================================================

const TEXT = {
  en: {
    title: 'Purchase Report',
    back: '← Dashboard',
    sub: 'Purchase register — by crop and broker: bags, weight, rate, amount, adat and bill amount.',
    from: 'From',
    to: 'To',
    today: 'Today',
    d7: '7 days',
    d30: '30 days',
    make: 'Make PDF / Print',
    none: 'No weighed purchases in these dates',
    note: 'Product = Net wt × Rate · Adat Comm = crop brokerage % (1.25%, Cotton 1%) · Bill Amount = Total Product + Adat Comm. Every weighed token is included.',
    popup: 'Allow pop-ups for this website to print',
    wait: 'Please wait…',
    load: 'Could not load. Please try again',
  },
  hi: {
    title: 'खरीद रिपोर्ट',
    back: '← डैशबोर्ड',
    sub: 'खरीद रजिस्टर — फसल और दलाल अनुसार: बोरी, वजन, दर, रकम, अडत और बिल रकम।',
    from: 'से',
    to: 'तक',
    today: 'आज',
    d7: '7 दिन',
    d30: '30 दिन',
    make: 'PDF बनाएं / प्रिंट',
    none: 'इन तारीखों में कोई तौली हुई खरीद नहीं',
    note: 'Product = वजन × दर · Adat = फसल की दलाली % (1.25%, कपास 1%) · बिल रकम = कुल + अडत। हर तौला हुआ टोकन शामिल है।',
    popup: 'प्रिंट के लिए इस वेबसाइट के पॉप-अप चालू करें',
    wait: 'कृपया रुकें…',
    load: 'नहीं खुला। फिर से कोशिश करें',
  },
  mr: {
    title: 'खरेदी रिपोर्ट',
    back: '← डॅशबोर्ड',
    sub: 'खरेदी रजिस्टर — पीक आणि अडत्यानुसार: पोती, वजन, दर, रक्कम, अडत आणि बिल रक्कम.',
    from: 'पासून',
    to: 'पर्यंत',
    today: 'आज',
    d7: '7 दिवस',
    d30: '30 दिवस',
    make: 'PDF बनवा / प्रिंट',
    none: 'या तारखांमध्ये तोललेली खरेदी नाही',
    note: 'Product = वजन × दर · Adat = पिकाची अडत % (1.25%, कापूस 1%) · बिल रक्कम = एकूण + अडत. प्रत्येक तोललेला टोकन यात आहे.',
    popup: 'प्रिंटसाठी या वेबसाइटचे पॉप-अप चालू करा',
    wait: 'कृपया थांबा…',
    load: 'उघडले नाही. पुन्हा प्रयत्न करा',
  },
}

const pad = (v) => String(v).padStart(2, '0')
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const ago = (k) => {
  const d = new Date()
  d.setDate(d.getDate() - k)
  return ymd(d)
}

export default function BuyerPurchase({ lang, acc, onBack, onExpired }) {
  const T = TEXT[lang] || TEXT.en
  const today = ymd(new Date())
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(today)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  async function make() {
    setMsg('')
    const w = window.open('', '_blank', 'width=900,height=900')
    if (!w) return setMsg(T.popup)
    w.document.write('<p style="font-family:system-ui;padding:24px">…</p>')
    setBusy(true)
    try {
      const d = await fetchBuyerPurchase(acc.token, from, to)
      if (!d?.ok) {
        w.close()
        return setMsg(T.load)
      }
      if (!(d.rows || []).length) {
        w.close()
        return setMsg(T.none)
      }
      printPurchase({ buyer: d.buyer || acc.name, mandi: d.mandi || acc.mandi_name, address: d.address, from, to, rows: d.rows }, w)
    } catch (e) {
      w.close()
      if (e?.message === 'SESSION_EXPIRED') onExpired()
      else setMsg(T.load)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="bp-card fb">
      <div className="bp-top">
        <div>
          <div className="bp-muted">{acc.name}</div>
          <h1 className="bp-name">📑 {T.title}</h1>
          <div className="bp-muted bp-small">{T.sub}</div>
        </div>
        <button type="button" className="bp-btn bp-btn-outline" onClick={onBack}>
          {T.back}
        </button>
      </div>

      <div className="tb-dates ex-two">
        <label>
          <span>{T.from}</span>
          <input type="date" className="bp-input" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} />
        </label>
        <label>
          <span>{T.to}</span>
          <input type="date" className="bp-input" value={to} min={from} max={today} onChange={(e) => e.target.value && setTo(e.target.value)} />
        </label>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '8px 0' }}>
        {[
          [0, T.today],
          [6, T.d7],
          [29, T.d30],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            className="bp-btn bp-btn-outline"
            style={{ padding: '6px 14px' }}
            onClick={() => {
              setTo(today)
              setFrom(ago(k))
              setMsg('')
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="fb-actions pb-one" style={{ margin: '14px 0' }}>
        <button type="button" className="bp-btn" disabled={busy} onClick={make}>
          📄 {busy ? T.wait : T.make}
        </button>
      </div>
      {msg && <div className="fb-ok">{msg}</div>}
      <p className="bp-muted bp-small">{T.note}</p>
    </div>
  )
}