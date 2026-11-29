import { useEffect, useMemo, useState } from 'react'
import { inr, prettyDate } from '../data'
import { fetchOpenBuyerBills, sendBuyerBill, mergeBuyerBill, fetchBuyerBillPrint } from '../trader/brokerHomeApi'
import { printBuyerBill, printBuyerBills } from '../trader/buyerBillPrint'
import './FarmerBill.css'

// =============================================================================
// Buyer bill (website) — same as the app's "Generate Buyer Bill" screen:
//   one card per buyer + date + crop → brokerage is the crop's FIXED % from Admin
//   (nobody types it) → TDS switch per card (OFF by default; ON = 2% of brokerage
//   is cut) → Send · Send all · late token → "Add to Bill No. X" → print
// =============================================================================

const TEXT = {
  en: {
    title: 'Buyer bills',
    back: '← Dashboard',
    sub: 'One bill per buyer, date and crop — brokerage % is fixed by the mandi admin',
    date: 'Date',
    prev: '‹',
    next: '›',
    otherDates: 'Other dates',
    none: 'No buyer bills for this date',
    tokens: 'tokens',
    qtl: 'qtl',
    bags: 'bags',
    transferred: 'Transferred',
    from: 'from',
    waiting: 'Waiting',
    notWeighed: 'not weighed',
    noFarmerBill: 'farmer bill not made',
    waitHint: 'This bill can be sent when all tokens are ready',
    amount: 'Amount',
    brokerage: 'Brokerage',
    tds: 'TDS 2% on brokerage',
    tdsSwitch: 'Cut TDS',
    tdsOn: '2% of brokerage will be cut',
    tdsOff: 'No TDS on this bill',
    total: 'Net payable by buyer',
    send: 'Send bill',
    sendAll: 'Send all',
    addTo: 'Add to Bill No.',
    sent: 'Bill sent',
    billNo: 'Bill No.',
    wait: 'Please wait…',
    made: 'Bill made',
    madeMany: 'Bills made',
    print: 'Print',
    printAll: 'Print all',
    ok: 'Done',
    added: 'Added to bill',
    popup: 'Allow pop-ups for this website to print the bill',
    load: 'Could not load. Please try again',
    errors: {
      nothing: 'Nothing left to bill on this card',
      changed: 'The list changed (new tokens came) — please check and press again',
      not_found: 'Bill not found',
      server: 'Server error. Please try again',
    },
  },
  hi: {
    title: 'खरीदार बिल',
    back: '← डैशबोर्ड',
    sub: 'हर खरीदार, तारीख और फसल का एक बिल — दलाली % मंडी एडमिन ने तय किया है',
    date: 'तारीख',
    prev: '‹',
    next: '›',
    otherDates: 'दूसरी तारीखें',
    none: 'इस तारीख का कोई खरीदार बिल नहीं',
    tokens: 'टोकन',
    qtl: 'क्विंटल',
    bags: 'बोरी',
    transferred: 'ट्रांसफर',
    from: 'से',
    waiting: 'बाकी',
    notWeighed: 'तौल नहीं हुआ',
    noFarmerBill: 'किसान बिल नहीं बना',
    waitHint: 'सब टोकन तैयार होने पर यह बिल भेज सकते हैं',
    amount: 'रकम',
    brokerage: 'दलाली',
    tds: 'दलाली पर TDS 2%',
    tdsSwitch: 'TDS काटें',
    tdsOn: 'दलाली का 2% TDS कटेगा',
    tdsOff: 'इस बिल पर TDS नहीं',
    total: 'खरीदार की देय रकम',
    send: 'बिल भेजें',
    sendAll: 'सब भेजें',
    addTo: 'बिल नं. में जोड़ें',
    sent: 'बिल भेजा गया',
    billNo: 'बिल नं.',
    wait: 'कृपया रुकें…',
    made: 'बिल बन गया',
    madeMany: 'बिल बन गए',
    print: 'प्रिंट',
    printAll: 'सब प्रिंट करें',
    ok: 'ठीक है',
    added: 'बिल में जोड़ा गया',
    popup: 'बिल प्रिंट के लिए इस वेबसाइट के पॉप-अप चालू करें',
    load: 'नहीं खुला। फिर से कोशिश करें',
    errors: {
      nothing: 'इस कार्ड में बिल के लिए कुछ बाकी नहीं',
      changed: 'सूची बदल गई (नए टोकन आए) — जांच कर फिर से दबाएं',
      not_found: 'बिल नहीं मिला',
      server: 'सर्वर त्रुटि। फिर से कोशिश करें',
    },
  },
  mr: {
    title: 'खरेदीदार बिल',
    back: '← डॅशबोर्ड',
    sub: 'प्रत्येक खरेदीदार, तारीख आणि पिकाचे एक बिल — अडत % मंडी अ‍ॅडमिनने ठरवली आहे',
    date: 'तारीख',
    prev: '‹',
    next: '›',
    otherDates: 'इतर तारखा',
    none: 'या तारखेचे कोणतेही खरेदीदार बिल नाही',
    tokens: 'टोकन',
    qtl: 'क्विंटल',
    bags: 'पोती',
    transferred: 'ट्रान्सफर',
    from: 'कडून',
    waiting: 'बाकी',
    notWeighed: 'वजन झाले नाही',
    noFarmerBill: 'शेतकरी बिल झाले नाही',
    waitHint: 'सर्व टोकन तयार झाल्यावर हे बिल पाठवता येईल',
    amount: 'रक्कम',
    brokerage: 'अडत',
    tds: 'अडतीवर TDS 2%',
    tdsSwitch: 'TDS कापा',
    tdsOn: 'अडतीचा 2% TDS कापला जाईल',
    tdsOff: 'या बिलावर TDS नाही',
    total: 'खरेदीदाराची देय रक्कम',
    send: 'बिल पाठवा',
    sendAll: 'सर्व पाठवा',
    addTo: 'बिल नं. मध्ये जोडा',
    sent: 'बिल पाठवले',
    billNo: 'बिल नं.',
    wait: 'कृपया थांबा…',
    made: 'बिल तयार झाले',
    madeMany: 'बिले तयार झाली',
    print: 'प्रिंट',
    printAll: 'सर्व प्रिंट करा',
    ok: 'ठीक आहे',
    added: 'बिलात जोडले',
    popup: 'बिल प्रिंटसाठी या वेबसाइटचे पॉप-अप चालू करा',
    load: 'उघडले नाही. पुन्हा प्रयत्न करा',
    errors: {
      nothing: 'या कार्डमध्ये बिलासाठी काहीही बाकी नाही',
      changed: 'यादी बदलली (नवीन टोकन आले) — तपासून पुन्हा दाबा',
      not_found: 'बिल सापडले नाही',
      server: 'सर्व्हर त्रुटी. पुन्हा प्रयत्न करा',
    },
  },
}

const num = (v) => Number(v) || 0
const qtl = (v) => num(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })
const money2 = (v) => '₹' + num(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const indiaToday = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10)
const shiftDay = (ymd, days) => {
  const d = new Date(ymd + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
const cardKey = (c) => `${c.buyer_profile_id}|${c.bill_date}|${c.commodity_name}`

/** Same sums as the app: brokerage per token = round(amount × crop %) / 100 (paise),
 *  split lines per %, TDS = 2% of brokerage, total rounded to rupees */
function cardMoney(card, applyTds) {
  const lines = card.lines || []
  const gross = lines.reduce((s, l) => s + num(l.amount), 0)
  const byPct = new Map()
  for (const l of lines) {
    const pct = l.brokerage_percent == null ? 1.25 : num(l.brokerage_percent)
    const amt = Math.round(num(l.amount) * pct) / 100
    const g = byPct.get(pct) || { pct, base: 0, amount: 0 }
    g.base += num(l.amount)
    g.amount += amt
    byPct.set(pct, g)
  }
  const splits = [...byPct.values()].sort((a, b) => a.pct - b.pct)
  const brokerage = Math.round(splits.reduce((s, g) => s + g.amount, 0) * 100) / 100
  const tds = applyTds ? Math.round(brokerage * 2) / 100 : 0
  const total = Math.round(gross + brokerage - tds)
  return { gross, splits, brokerage, tds, total }
}

export default function BuyerBill({ lang, acc, onBack, onExpired }) {
  const T = TEXT[lang] || TEXT.en
  const [cards, setCards] = useState([])
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)
  const [date, setDate] = useState(indiaToday())
  const [tdsOn, setTdsOn] = useState({}) // card key → true (OFF by default, like the app)
  const [busy, setBusy] = useState('') // card key, or 'all'
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [done, setDone] = useState(null) // { list: [print data], added: bool }

  useEffect(() => {
    let alive = true
    setLoading(true)
    fetchOpenBuyerBills(acc.token)
      .then((d) => alive && setCards(d))
      .catch((e) => {
        if (!alive) return
        if (e.message === 'SESSION_EXPIRED') onExpired()
        else setErr(T.load)
      })
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acc.token, reload])

  const shown = useMemo(() => cards.filter((c) => c.bill_date === date), [cards, date])
  const otherDates = useMemo(() => {
    const m = new Map()
    for (const c of cards) if (c.bill_date !== date) m.set(c.bill_date, (m.get(c.bill_date) || 0) + 1)
    return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0]))
  }, [cards, date])

  // Send all — only when every card of the date is ready and none has a bill already (same as the app)
  const canSendAll =
    shown.length > 1 && shown.every((c) => c.ready_to_send && !c.sent_bill && (c.lines || []).length > 0)

  function showError(r) {
    if (r?.error === 'changed') {
      setInfo(T.errors.changed)
      setReload((n) => n + 1)
    } else {
      setErr(T.errors[r?.error] || T.errors.server)
      if (r?.error === 'nothing') setReload((n) => n + 1)
    }
  }

  function caught(e) {
    if (e?.message === 'SESSION_EXPIRED') onExpired()
    else setErr(T.errors.server)
  }

  async function send(card) {
    setErr('')
    setInfo('')
    setBusy(cardKey(card))
    try {
      const r = await sendBuyerBill(
        acc.token,
        card.buyer_profile_id,
        card.bill_date,
        (card.lines || []).map((l) => l.token_id),
        !!tdsOn[cardKey(card)],
        card.commodity_name,
      )
      if (!r?.ok) return showError(r)
      setDone({ list: [r], added: false })
    } catch (e) {
      caught(e)
    } finally {
      setBusy('')
    }
  }

  async function merge(card) {
    setErr('')
    setInfo('')
    setBusy(cardKey(card))
    try {
      const r = await mergeBuyerBill(
        acc.token,
        card.sent_bill.id,
        (card.lines || []).map((l) => l.token_id),
      )
      if (!r?.ok) return showError(r)
      setDone({ list: [r], added: true })
    } catch (e) {
      caught(e)
    } finally {
      setBusy('')
    }
  }

  async function sendAll() {
    setErr('')
    setInfo('')
    setBusy('all')
    const made = []
    try {
      for (const card of shown) {
        const r = await sendBuyerBill(
          acc.token,
          card.buyer_profile_id,
          card.bill_date,
          (card.lines || []).map((l) => l.token_id),
          !!tdsOn[cardKey(card)],
          card.commodity_name,
        )
        if (!r?.ok) {
          showError(r)
          break
        }
        made.push(r)
      }
    } catch (e) {
      caught(e)
    } finally {
      setBusy('')
    }
    if (made.length) setDone({ list: made, added: false })
    else setReload((n) => n + 1)
  }

  async function printSent(card) {
    setErr('')
    // open the window now (on the click), else the browser blocks it as a pop-up
    const w = window.open('', '_blank', 'width=800,height=900')
    if (!w) return alert(T.popup)
    try {
      const d = await fetchBuyerBillPrint(acc.token, card.sent_bill.id)
      if (!d?.ok) {
        w.close()
        return setErr(T.errors[d?.error] || T.errors.server)
      }
      printBuyerBill(d, w)
    } catch (e) {
      w.close()
      caught(e)
    }
  }

  function closeDone() {
    setDone(null)
    setTdsOn({})
    setReload((n) => n + 1)
  }

  // ---------------------------------------------------------------- bill(s) made
  if (done) {
    const one = done.list.length === 1 ? done.list[0] : null
    return (
      <div className="bp-card fb-done">
        <div className="fb-done-tick">✓</div>
        <h1 className="bp-name">{done.added ? T.added : one ? T.made : `${T.madeMany} (${done.list.length})`}</h1>
        {one ? (
          <>
            <p className="bp-muted">
              {T.billNo} <b>{one.bill?.bill_code || one.bill?.bill_no}</b> · {one.buyer?.firm || one.buyer?.name}
            </p>
            <div className="fb-done-amt">{inr(one.bill?.total_amount)}</div>
          </>
        ) : (
          <div className="bp-list" style={{ textAlign: 'left', margin: '12px 0' }}>
            {done.list.map((d) => (
              <div key={d.bill?.id || d.bill_id} className="bp-line">
                <div>
                  <b>
                    {T.billNo} {d.bill?.bill_code || d.bill?.bill_no}
                  </b>
                  <div className="bp-muted bp-small">{d.buyer?.firm || d.buyer?.name}</div>
                </div>
                <div className="bp-line-amt">{inr(d.bill?.total_amount)}</div>
              </div>
            ))}
          </div>
        )}
        <div className="fb-actions">
          <button
            type="button"
            className="bp-btn"
            onClick={() => {
              const ok = one ? printBuyerBill(one) : printBuyerBills(done.list, undefined, T.title)
              if (!ok) alert(T.popup)
            }}
          >
            🖨 {one ? T.print : T.printAll}
          </button>
          <button type="button" className="bp-btn bp-btn-outline" onClick={closeDone}>
            {T.ok}
          </button>
        </div>
        <button type="button" className="fb-link" onClick={onBack}>
          {T.back}
        </button>
      </div>
    )
  }

  // ---------------------------------------------------------------- cards
  return (
    <div className="bp-card fb">
      <div className="bp-top">
        <div>
          <div className="bp-muted">{acc.name}</div>
          <h1 className="bp-name">{T.title}</h1>
          <div className="bp-muted bp-small">{T.sub}</div>
        </div>
        <button type="button" className="bp-btn bp-btn-outline" onClick={onBack}>
          {T.back}
        </button>
      </div>

      {/* date bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '12px 0', flexWrap: 'wrap' }}>
        <b>{T.date}</b>
        <button type="button" className="bp-btn bp-btn-outline" onClick={() => setDate(shiftDay(date, -1))}>
          {T.prev}
        </button>
        <input
          type="date"
          className="bp-input"
          style={{ maxWidth: 170 }}
          value={date}
          max={indiaToday()}
          onChange={(e) => e.target.value && setDate(e.target.value)}
        />
        <button
          type="button"
          className="bp-btn bp-btn-outline"
          disabled={date >= indiaToday()}
          onClick={() => setDate(shiftDay(date, 1))}
        >
          {T.next}
        </button>
        <span className="bp-muted bp-small">{prettyDate(date, lang)}</span>
      </div>

      {/* other dates that have cards */}
      {otherDates.length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12, alignItems: 'center' }}>
          <span className="bp-muted bp-small">{T.otherDates}:</span>
          {otherDates.map(([d, n]) => (
            <button key={d} type="button" className="bp-tag" style={{ cursor: 'pointer', border: 0 }} onClick={() => setDate(d)}>
              {prettyDate(d, lang)} ({n})
            </button>
          ))}
        </div>
      )}

      {info && <div className="fb-ok">{info}</div>}
      {err && <div className="bp-error">{err}</div>}

      {canSendAll && (
        <div className="fb-actions pb-one" style={{ marginBottom: 12 }}>
          <button type="button" className="bp-btn" disabled={!!busy} onClick={sendAll}>
            📤 {busy === 'all' ? T.wait : `${T.sendAll} (${shown.length})`}
          </button>
        </div>
      )}

      {loading ? (
        <div className="bp-empty">{T.wait}</div>
      ) : shown.length === 0 ? (
        <div className="bp-empty">{T.none}</div>
      ) : (
        shown.map((card) => {
          const key = cardKey(card)
          const applyTds = !!tdsOn[key]
          const m = cardMoney(card, applyTds)
          const lines = card.lines || []
          const waiting = card.waiting_tokens || []
          const isBusy = busy === key || busy === 'all'
          return (
            <div
              key={key}
              style={{
                border: '1.5px solid var(--bp-line, #dbe7ea)',
                borderRadius: 16,
                padding: 14,
                marginBottom: 14,
                background: '#fff',
              }}
            >
              <div className="fb-farmer set bb-buyer" style={{ marginBottom: 8 }}>
                <span>🏪</span>
                <b>{card.buyer_name}</b>
                <span className="bp-tag">{card.commodity_name}</span>
              </div>

              {/* tokens on this bill */}
              <div className="bb-items">
                {lines.map((l) => (
                  <div key={l.token_id} className="bp-line">
                    <div>
                      <b>
                        #{l.token_number} — {l.farmer_name || '-'}
                      </b>
                      {l.is_transferred && (
                        <span className="bp-tag">
                          {T.transferred}
                          {l.from_broker ? ` ${T.from} ${l.from_broker}` : ''}
                        </span>
                      )}
                      <div className="bp-muted bp-small">
                        {l.number_of_bags || 0} {T.bags} · {qtl(l.weight_quintal)} {T.qtl} × {inr(l.rate_per_quintal)}
                      </div>
                    </div>
                    <div className="bp-line-amt">{inr(l.amount)}</div>
                  </div>
                ))}
              </div>

              {/* tokens of this buyer not ready yet */}
              {waiting.length > 0 && (
                <div className="bp-error" style={{ marginTop: 8 }}>
                  <b>
                    {T.waiting} ({waiting.length}):
                  </b>{' '}
                  {waiting.map((w) => `#${w.token_number} ${w.weighed ? T.noFarmerBill : T.notWeighed}`).join(' · ')}
                  {!card.sent_bill && <div className="bp-small">{T.waitHint}</div>}
                </div>
              )}

              {/* already sent bill */}
              {card.sent_bill && lines.length === 0 && (
                <div className="fb-ok" style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between' }}>
                  <span>
                    ✓ {T.sent} — {T.billNo} <b>{card.sent_bill.bill_no}</b> · {inr(card.sent_bill.total_amount)}
                  </span>
                  <button type="button" className="bp-btn bp-btn-outline" onClick={() => printSent(card)}>
                    🖨 {T.print}
                  </button>
                </div>
              )}

              {lines.length > 0 && (
                <>
                  {!card.sent_bill && (
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        margin: '12px 0',
                        padding: '12px 14px',
                        borderRadius: 14,
                        border: `1.5px solid ${applyTds ? 'var(--bp-brand, #0e7490)' : 'var(--bp-line, #dbe7ea)'}`,
                        background: applyTds ? 'var(--bp-soft, #ecfeff)' : '#fff',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={applyTds}
                        disabled={isBusy}
                        onChange={(e) => setTdsOn((s) => ({ ...s, [key]: e.target.checked }))}
                        style={{ width: 22, height: 22, accentColor: 'var(--bp-brand, #0e7490)', flexShrink: 0 }}
                      />
                      <span style={{ display: 'grid', gap: 2 }}>
                        <b style={{ fontSize: 15 }}>{T.tdsSwitch}</b>
                        <small className="bp-muted">{applyTds ? T.tdsOn : T.tdsOff}</small>
                      </span>
                    </label>
                  )}

                  <div className="fb-total">
                    <div>
                      <span>
                        {T.amount} ({lines.length} {T.tokens})
                      </span>
                      <b>{inr(m.gross)}</b>
                    </div>
                    {m.splits.map((g) => (
                      <div key={g.pct}>
                        <span>
                          {T.brokerage} {g.pct}%{m.splits.length > 1 ? ` (${inr(g.base)})` : ''}
                        </span>
                        <b>+ {money2(g.amount)}</b>
                      </div>
                    ))}
                    {applyTds && !card.sent_bill && (
                      <div>
                        <span>{T.tds}</span>
                        <b>− {money2(m.tds)}</b>
                      </div>
                    )}
                    {!card.sent_bill && (
                      <div className="big">
                        <span>{T.total}</span>
                        <b>{inr(m.total)}</b>
                      </div>
                    )}
                  </div>

                  <div className="fb-actions pb-one">
                    {card.sent_bill ? (
                      <button type="button" className="bp-btn" disabled={!!busy} onClick={() => merge(card)}>
                        ➕ {busy === key ? T.wait : `${T.addTo} ${card.sent_bill.bill_no}`}
                      </button>
                    ) : (
                      <button type="button" className="bp-btn" disabled={!!busy || !card.ready_to_send} onClick={() => send(card)}>
                        🧾 {busy === key ? T.wait : T.send}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )
        })
      )}
    </div>
  )
}