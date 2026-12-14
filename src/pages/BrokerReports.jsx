import { useEffect, useState } from 'react'
import { inr } from '../data'
import { fetchSellerRegister } from '../trader/brokerHomeApi'
import { registerRows, printSellerRegister, dmy } from '../trader/sellerRegisterPrint'
import { fetchBuyerRegister, buyerRows, printBuyerRegister } from '../trader/buyerRegisterPrint'
import './FarmerBill.css'

// =============================================================================
// Reports (broker, website) — same as the app's Broker → Reports:
//   list of reports → Seller Register: From / To (today by default) → every
//   farmer bill of those days with totals → "PDF / Print" opens the register.
//   Buyer Register: same dates → every buyer bill, pick one buyer or all,
//   day totals + grand total → "PDF / Print" (same as the app).
//   Browser Back goes Register → Reports list; each screen opens at the top.
// =============================================================================

const TEXT = {
  en: {
    title: 'Reports',
    back: '← Dashboard',
    backList: '← Reports',
    seller: 'Seller Register',
    sellerSub: 'Farmer bills by date',
    from: 'From',
    to: 'To',
    today: 'Today',
    d7: '7 days',
    d30: '30 days',
    bills: 'Bills',
    qtl: 'Qtl',
    billAmt: 'Bill Amt',
    pay: 'Farmer Pay',
    none: 'No farmer bills in these dates',
    pdf: 'PDF / Print',
    hamali: 'Hamali',
    adv: 'Adv',
    popup: 'Allow pop-ups for this website to print',
    wait: 'Please wait…',
    load: 'Could not load. Please try again',
    buyerReg: 'Buyer Register',
    buyerSub: 'Buyer bills by date',
    allBuyers: 'All buyers',
    amount: 'Amount',
    brokerage: 'Brokerage',
    tds: 'TDS',
    total: 'Total',
    bags: 'Bags',
    noneBuyer: 'No buyer bills in these dates',
  },
  hi: {
    title: 'रिपोर्ट',
    back: '← डैशबोर्ड',
    backList: '← रिपोर्ट',
    seller: 'विक्रेता रजिस्टर',
    sellerSub: 'किसान बिल तारीख अनुसार',
    from: 'से',
    to: 'तक',
    today: 'आज',
    d7: '7 दिन',
    d30: '30 दिन',
    bills: 'बिल',
    qtl: 'क्विंटल',
    billAmt: 'बिल रकम',
    pay: 'देय',
    none: 'इन तारीखों में कोई किसान बिल नहीं',
    pdf: 'PDF / प्रिंट',
    hamali: 'हमाली',
    adv: 'एडवांस',
    popup: 'प्रिंट के लिए इस वेबसाइट के पॉप-अप चालू करें',
    wait: 'कृपया रुकें…',
    load: 'नहीं खुला। फिर से कोशिश करें',
    buyerReg: 'खरीदार रजिस्टर',
    buyerSub: 'खरीदार बिल तारीख अनुसार',
    allBuyers: 'सभी खरीदार',
    amount: 'रकम',
    brokerage: 'दलाली',
    tds: 'TDS',
    total: 'कुल',
    bags: 'बोरी',
    noneBuyer: 'इन तारीखों में कोई खरीदार बिल नहीं',
  },
  mr: {
    title: 'रिपोर्ट',
    back: '← डॅशबोर्ड',
    backList: '← रिपोर्ट',
    seller: 'विक्रेता रजिस्टर',
    sellerSub: 'शेतकरी बिले तारखेनुसार',
    from: 'पासून',
    to: 'पर्यंत',
    today: 'आज',
    d7: '7 दिवस',
    d30: '30 दिवस',
    bills: 'बिले',
    qtl: 'क्विंटल',
    billAmt: 'बिल रक्कम',
    pay: 'देय',
    none: 'या तारखांमध्ये शेतकरी बिल नाही',
    pdf: 'PDF / प्रिंट',
    hamali: 'हमाली',
    adv: 'ॲडव्हान्स',
    popup: 'प्रिंटसाठी या वेबसाइटचे पॉप-अप चालू करा',
    wait: 'कृपया थांबा…',
    load: 'उघडले नाही. पुन्हा प्रयत्न करा',
    buyerReg: 'खरेदीदार रजिस्टर',
    buyerSub: 'खरेदीदार बिले तारखेनुसार',
    allBuyers: 'सर्व खरेदीदार',
    amount: 'रक्कम',
    brokerage: 'दलाली',
    tds: 'TDS',
    total: 'एकूण',
    bags: 'पोती',
    noneBuyer: 'या तारखांमध्ये खरेदीदार बिल नाही',
  },
}

const pad = (v) => String(v).padStart(2, '0')
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const back = (k) => {
  const d = new Date()
  d.setDate(d.getDate() - k)
  return ymd(d)
}

export default function BrokerReports({ lang, acc, onBack, onExpired }) {
  const T = TEXT[lang] || TEXT.en
  const [open, setOpen] = useState(() => window.history.state?.br || '')

  // new screen → start at the top of the page
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [open])

  // browser Back / Forward → Register ↔ Reports list
  useEffect(() => {
    const onPop = (e) => setOpen(e.state?.br || '')
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  /** open a register (adds a step to the browser history) */
  const go = (k) => {
    window.history.pushState({ ...(window.history.state || {}), br: k }, '')
    setOpen(k)
  }
  /** ← Reports button: same as the browser Back button */
  const close = () => {
    if (window.history.state?.br) window.history.back()
    else setOpen('')
  }

  if (open === 'seller') return <SellerRegister T={T} acc={acc} onBack={close} onExpired={onExpired} />
  if (open === 'buyer') return <BuyerRegister T={T} acc={acc} onBack={close} onExpired={onExpired} />

  return (
    <div className="bp-card">
      <div className="bp-top">
        <div>
          <div className="bp-muted">{acc.name}</div>
          <h1 className="bp-name">📊 {T.title}</h1>
        </div>
        <button type="button" className="bp-btn bp-btn-outline" onClick={onBack}>
          {T.back}
        </button>
      </div>
      <div className="bp-list">
        <button type="button" className="bp-row pb-farmer" onClick={() => go('seller')}>
          <span className="pb-ico">🧾</span>
          <div className="bp-row-main">
            <div className="bp-row-who">{T.seller}</div>
            <div className="bp-muted bp-small">{T.sellerSub}</div>
          </div>
          <div className="bp-row-amt">›</div>
        </button>
        <button type="button" className="bp-row pb-farmer" onClick={() => go('buyer')}>
          <span className="pb-ico">🧾</span>
          <div className="bp-row-main">
            <div className="bp-row-who">{T.buyerReg}</div>
            <div className="bp-muted bp-small">{T.buyerSub}</div>
          </div>
          <div className="bp-row-amt">›</div>
        </button>
      </div>
    </div>
  )
}

function SellerRegister({ T, acc, onBack, onExpired }) {
  const today = ymd(new Date())
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(today)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    let alive = true
    setLoading(true)
    setMsg('')
    fetchSellerRegister(acc.token, from, to)
      .then((d) => {
        if (!alive) return
        if (!d?.ok) return setMsg(T.load)
        setData(d)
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
  }, [acc.token, from, to])

  const rows = data ? registerRows(data) : []
  const s = (k) => rows.reduce((a, r) => a + r[k], 0)
  const quick = (k) => {
    setTo(today)
    setFrom(back(k))
  }

  return (
    <div className="bp-card fb">
      <div className="bp-top">
        <div>
          <div className="bp-muted">{acc.name}</div>
          <h1 className="bp-name">🧾 {T.seller}</h1>
        </div>
        <button type="button" className="bp-btn bp-btn-outline" onClick={onBack}>
          {T.backList}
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
          <button key={k} type="button" className="bp-btn bp-btn-outline" style={{ padding: '6px 14px' }} onClick={() => quick(k)}>
            {label}
          </button>
        ))}
      </div>

      {msg && <div className="bp-error">{msg}</div>}

      {loading ? (
        <div className="bp-empty">{T.wait}</div>
      ) : rows.length === 0 ? (
        <div className="bp-empty">{T.none}</div>
      ) : (
        <>
          <div className="fb-total" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', textAlign: 'center' }}>
            {[
              [T.bills, rows.length],
              [T.qtl, s('qtl').toFixed(2)],
              [T.billAmt, inr(Math.round(s('billAmt')))],
              [T.pay, inr(Math.round(s('net')))],
            ].map(([label, v]) => (
              <div key={label} style={{ display: 'grid', gap: 2 }}>
                <span className="bp-muted bp-small">{label}</span>
                <b>{v}</b>
              </div>
            ))}
          </div>

          <div className="fb-actions pb-one" style={{ margin: '12px 0' }}>
            <button type="button" className="bp-btn" onClick={() => printSellerRegister({ firm: data.firm, from, to, rows, design: data.design }) || alert(T.popup)}>
              🖨 {T.pdf}
            </button>
          </div>

          <div className="bp-list">
            {rows.map((r, i) => (
              <div key={r.id}>
                {(i === 0 || rows[i - 1].date !== r.date) && <div className="fb-ded-title">{dmy(r.date)}</div>}
                <div className="bp-line">
                  <div style={{ minWidth: 0 }}>
                    <b>
                      <span className="bp-tag" style={{ marginRight: 6 }}>
                        {r.billNo}
                      </span>
                      {r.seller}
                    </b>
                    <div className="bp-muted bp-small">
                      {r.city} · {r.qtl.toFixed(2)} qtl · {T.billAmt} {inr(Math.round(r.billAmt))} · {T.hamali} {inr(Math.round(r.hamali))}
                      {r.advance > 0.004 ? ` · ${T.adv} ${inr(Math.round(r.advance))}` : ''} · {r.mode}
                    </div>
                  </div>
                  <div className="bp-line-amt">{inr(Math.round(r.net))}</div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function BuyerRegister({ T, acc, onBack, onExpired }) {
  const today = ymd(new Date())
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(today)
  const [data, setData] = useState(null)
  const [buyer, setBuyer] = useState('') // '' = all buyers
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    let alive = true
    setLoading(true)
    setMsg('')
    fetchBuyerRegister(acc.token, from, to)
      .then((d) => {
        if (!alive) return
        if (!d?.ok) return setMsg(T.load)
        setData(d)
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
  }, [acc.token, from, to])

  const all = data ? buyerRows(data) : []
  // buyers in these dates (for the dropdown), A → Z
  const buyers = []
  for (const r of all) {
    const key = r.buyerId || r.buyer
    if (!buyers.some((b) => b.key === key)) buyers.push({ key, name: r.buyer, phone: r.phone })
  }
  buyers.sort((a, b) => a.name.localeCompare(b.name))
  const picked = buyers.find((b) => b.key === buyer) || null
  const rows = picked ? all.filter((r) => (r.buyerId || r.buyer) === picked.key) : all
  const s = (k) => rows.reduce((a, r) => a + r[k], 0)
  const quick = (k) => {
    setTo(today)
    setFrom(back(k))
  }

  return (
    <div className="bp-card fb">
      <div className="bp-top">
        <div>
          <div className="bp-muted">{acc.name}</div>
          <h1 className="bp-name">🧾 {T.buyerReg}</h1>
        </div>
        <button type="button" className="bp-btn bp-btn-outline" onClick={onBack}>
          {T.backList}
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
          <button key={k} type="button" className="bp-btn bp-btn-outline" style={{ padding: '6px 14px' }} onClick={() => quick(k)}>
            {label}
          </button>
        ))}
      </div>

      {buyers.length > 0 && (
        <select className="bp-input" style={{ width: '100%', margin: '4px 0 8px' }} value={picked ? picked.key : ''} onChange={(e) => setBuyer(e.target.value)}>
          <option value="">{T.allBuyers}</option>
          {buyers.map((b) => (
            <option key={b.key} value={b.key}>
              {b.name}
            </option>
          ))}
        </select>
      )}

      {picked && (
        <div className="bp-line" style={{ marginBottom: 8 }}>
          <div style={{ minWidth: 0 }}>
            <b>{picked.name}</b>
            {picked.phone && <div className="bp-muted bp-small">📞 {picked.phone}</div>}
          </div>
          <div className="bp-line-amt">{inr(Math.round(s('total')))}</div>
        </div>
      )}

      {msg && <div className="bp-error">{msg}</div>}

      {loading ? (
        <div className="bp-empty">{T.wait}</div>
      ) : rows.length === 0 ? (
        <div className="bp-empty">{T.noneBuyer}</div>
      ) : (
        <>
          <div className="fb-total" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', textAlign: 'center' }}>
            {[
              [T.bills, rows.length],
              [T.qtl, s('qtl').toFixed(2)],
              [T.amount, inr(Math.round(s('amount')))],
              [T.total, inr(Math.round(s('total')))],
            ].map(([label, v]) => (
              <div key={label} style={{ display: 'grid', gap: 2 }}>
                <span className="bp-muted bp-small">{label}</span>
                <b>{v}</b>
              </div>
            ))}
          </div>

          <div className="fb-actions pb-one" style={{ margin: '12px 0' }}>
            <button
              type="button"
              className="bp-btn"
              onClick={() => printBuyerRegister({ firm: data.firm, from, to, rows, onlyBuyer: picked ? picked.name : '' }) || alert(T.popup)}
            >
              🖨 {T.pdf}
            </button>
          </div>

          <div className="bp-list">
            {rows.map((r, i) => (
              <div key={r.id}>
                {(i === 0 || rows[i - 1].date !== r.date) && <div className="fb-ded-title">{dmy(r.date)}</div>}
                <div className="bp-line">
                  <div style={{ minWidth: 0 }}>
                    <b>
                      <span className="bp-tag" style={{ marginRight: 6 }}>
                        {r.billNo}
                      </span>
                      {r.buyer}
                    </b>
                    <div className="bp-muted bp-small">
                      {r.crops} · {r.bags} {T.bags} · {r.qtl.toFixed(2)} qtl · {T.amount} {inr(Math.round(r.amount))} · {T.brokerage}{' '}
                      {inr(Math.round(r.brokerage))}
                      {r.tds > 0.004 ? ` · ${T.tds} ${inr(Math.round(r.tds))}` : ''}
                    </div>
                  </div>
                  <div className="bp-line-amt">{inr(Math.round(r.total))}</div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
