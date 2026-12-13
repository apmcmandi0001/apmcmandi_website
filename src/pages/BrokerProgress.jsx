import { useEffect, useState } from 'react'
import { inr, prettyDate } from '../data'
import { fetchBrokerProgress } from '../trader/brokerHomeApi'
import { cancelWindow, cancelAuction } from '../trader/auctionCancelApi'
import './BrokerExtra.css'

// =============================================================================
// Token progress (website) — same as the app's "Token progress":
//   pick a date → every token of mine on that date with its stage
//   Entry → Auction → Weight → Farmer bill.  Weighed tokens get a
//   "Make farmer bill" button.  Banner shows how many tokens are in the Bin.
//   Village of the farmer is shown small at the top right ('-' if not written).
//   Dec 2026: auctioned, not weighed → "Farmer refused rate" (Take back / Auction
//   again), only within the mandi's minutes after the auction (default 60) —
//   shows the minutes left; after that a grey box "contact the mandi admin".
// =============================================================================

const TEXT = {
  en: {
    title: 'Token progress',
    back: '← Dashboard',
    today: 'Today',
    all: 'All',
    auction: 'Auction pending',
    weight: 'Weight pending',
    bill: 'Bill to make',
    pending: 'In pending bills',
    done: 'Bill done',
    steps: ['Entry', 'Auction', 'Weight', 'Bill'],
    none: 'No tokens on this date',
    noneHere: 'No tokens in this group',
    est: 'Est.',
    qtl: 'qtl',
    makeBill: 'Make farmer bill',
    openPending: 'Open pending bills',
    bin: '{n} tokens in the Bin (not auctioned in their week)',
    openBin: 'Open Bin',
    wait: 'Please wait…',
    load: 'Could not load. Please try again',
    refuse: 'Farmer refused rate',
    left: '{m} min left',
    over: '{m} minutes are over — contact the mandi admin to cancel',
    overHour: '1 hour is over — contact the mandi admin to cancel',
    reason: 'Reason',
    reasons: ['Low rate', 'Farmer took goods back', 'Other'],
    note: 'Note (optional)',
    next: 'What next?',
    withdrawn: 'Take back (cancel token)',
    withdrawnSub: 'Farmer takes the goods back',
    reauction: 'Auction again',
    reauctionSub: 'Token goes back to the auction list',
    confirm: 'Confirm',
    close: 'Cancel',
    pickReason: 'Pick a reason',
    doneWithdrawn: 'Token cancelled',
    doneReauction: 'Token back in the auction list',
    errWeighed: 'Already weighed — cannot cancel now',
    errNoAuction: 'This token has no auction',
    errNotYours: 'Not your token',
    errServer: 'Could not cancel. Please try again',
  },
  hi: {
    title: 'टोकन प्रगति',
    back: '← डैशबोर्ड',
    today: 'आज',
    all: 'सभी',
    auction: 'लिलाव बाकी',
    weight: 'तोलाई बाकी',
    bill: 'बिल बनाना है',
    pending: 'पेंडिंग बिल में',
    done: 'बिल बन गया',
    steps: ['एंट्री', 'लिलाव', 'तोलाई', 'बिल'],
    none: 'इस दिन कोई टोकन नहीं',
    noneHere: 'इस समूह में कोई टोकन नहीं',
    est: 'अनुमानित',
    qtl: 'क्विंटल',
    makeBill: 'किसान बिल बनाएं',
    openPending: 'पेंडिंग बिल खोलें',
    bin: '{n} टोकन बिन में हैं (हफ़्ते में लिलाव नहीं हुआ)',
    openBin: 'बिन खोलें',
    wait: 'कृपया रुकें…',
    load: 'नहीं खुला। फिर से कोशिश करें',
    refuse: 'किसान ने भाव मना किया',
    left: '{m} मिनट बाकी',
    over: '{m} मिनट पूरे हो गए, रद्द करने के लिए मंडी एडमिन से संपर्क करें',
    overHour: '1 घंटा पूरा हो गया, रद्द करने के लिए मंडी एडमिन से संपर्क करें',
    reason: 'कारण',
    reasons: ['भाव कम', 'किसान माल वापस ले गया', 'अन्य'],
    note: 'नोट (ज़रूरी नहीं)',
    next: 'अब क्या करें?',
    withdrawn: 'टोकन रद्द',
    withdrawnSub: 'किसान माल वापस ले गया',
    reauction: 'फिर से लिलाव',
    reauctionSub: 'टोकन लिलाव लिस्ट में वापस',
    confirm: 'पक्का करें',
    close: 'रद्द',
    pickReason: 'कारण चुनें',
    doneWithdrawn: 'टोकन रद्द हुआ',
    doneReauction: 'टोकन फिर से लिलाव में',
    errWeighed: 'तोल हो चुका है — अब रद्द नहीं हो सकता',
    errNoAuction: 'इस टोकन का लिलाव नहीं हुआ',
    errNotYours: 'यह आपका टोकन नहीं है',
    errServer: 'रद्द नहीं हुआ। फिर से कोशिश करें',
  },
  mr: {
    title: 'टोकन प्रगती',
    back: '← डॅशबोर्ड',
    today: 'आज',
    all: 'सर्व',
    auction: 'लिलाव बाकी',
    weight: 'तोलाई बाकी',
    bill: 'बिल करायचे',
    pending: 'पेंडिंग बिलमध्ये',
    done: 'बिल झाले',
    steps: ['एंट्री', 'लिलाव', 'तोलाई', 'बिल'],
    none: 'या दिवशी टोकन नाही',
    noneHere: 'या गटात टोकन नाही',
    est: 'अंदाजे',
    qtl: 'क्विंटल',
    makeBill: 'शेतकरी बिल बनवा',
    openPending: 'पेंडिंग बिल उघडा',
    bin: '{n} टोकन बिनमध्ये आहेत (आठवड्यात लिलाव झाला नाही)',
    openBin: 'बिन उघडा',
    wait: 'कृपया थांबा…',
    load: 'उघडले नाही. पुन्हा प्रयत्न करा',
    refuse: 'शेतकऱ्याने भाव नाकारला',
    left: '{m} मिनिटे बाकी',
    over: '{m} मिनिटे पूर्ण झाली, रद्द करण्यासाठी मंडी ॲडमिनशी संपर्क करा',
    overHour: '1 तास पूर्ण झाला, रद्द करण्यासाठी मंडी ॲडमिनशी संपर्क करा',
    reason: 'कारण',
    reasons: ['भाव कमी', 'शेतकऱ्याने माल परत नेला', 'इतर'],
    note: 'नोट (गरजेचे नाही)',
    next: 'आता काय करायचे?',
    withdrawn: 'टोकन रद्द',
    withdrawnSub: 'शेतकऱ्याने माल परत नेला',
    reauction: 'पुन्हा लिलाव',
    reauctionSub: 'टोकन लिलाव यादीत परत',
    confirm: 'पक्के करा',
    close: 'रद्द',
    pickReason: 'कारण निवडा',
    doneWithdrawn: 'टोकन रद्द झाले',
    doneReauction: 'टोकन पुन्हा लिलावात',
    errWeighed: 'तोलाई झाली आहे — आता रद्द होणार नाही',
    errNoAuction: 'या टोकनचा लिलाव झाला नाही',
    errNotYours: 'हे तुमचे टोकन नाही',
    errServer: 'रद्द झाले नाही. पुन्हा प्रयत्न करा',
  },
}

const STAGES = ['auction', 'weight', 'bill', 'pending', 'done']
const num = (v) => Number(v) || 0
const qtl = (v) => num(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })
const ymd = (d) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return z.toISOString().slice(0, 10)
}
const addDays = (s, n) => {
  const [y, m, d] = String(s).split('-').map(Number)
  const x = new Date(y, m - 1, d)
  x.setDate(x.getDate() + n)
  return ymd(x)
}

/** How far the token has gone */
function stageOf(t) {
  if (t.status === 'completed' || t.has_patti) return 'done'
  if (t.in_pending) return 'pending'
  if (t.total_weight_quintal != null || t.status === 'weighed') return 'bill'
  if (t.auctioned || t.status === 'auctioned') return 'weight'
  return 'auction'
}
const STEPS_DONE = { auction: 1, weight: 2, bill: 3, pending: 3, done: 4 }

export default function BrokerProgress({ lang, acc, initialDate, onBack, onExpired, onMakeBill, onOpenPending, onOpenBin, onOpenToken }) {
  const T = TEXT[lang] || TEXT.en
  const today = ymd(new Date())
  const [date, setDate] = useState(initialDate || today)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [filter, setFilter] = useState('all')
  const [reload, setReload] = useState(0)
  // Dec 2026: seconds left to cancel per token (server clock, at load time)
  const [windows, setWindows] = useState({ left: {}, minutes: 60, at: Date.now() })
  const [now, setNow] = useState(Date.now())
  const [refusing, setRefusing] = useState(null) // token row in the "Farmer refused rate" box
  const [notice, setNotice] = useState('')

  // the "min left" counts down by itself
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    let alive = true
    setLoading(true)
    setMsg('')
    fetchBrokerProgress(acc.token, date)
      .then(async (d) => {
        if (!alive) return
        setData(d)
        // time left to cancel: auctioned tokens not weighed yet
        const open = (d?.tokens || []).filter((t) => stageOf(t) === 'weight')
        const left = {}
        let minutes = 60
        await Promise.all(
          open.map((t) =>
            cancelWindow(t.id)
              .then((w) => {
                if (w?.ok) {
                  left[t.id] = Number(w.seconds_left) || 0
                  minutes = Number(w.minutes) || minutes
                }
              })
              .catch(() => {}),
          ),
        )
        if (alive) setWindows({ left, minutes, at: Date.now() })
      })
      .catch((e) => {
        if (!alive) return
        if (e.message === 'SESSION_EXPIRED') onExpired()
        else setMsg(T.load)
      })
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acc.token, date, reload])

  /** seconds left to cancel this token now (undefined = not known → allow, the server checks) */
  const leftNow = (t) => {
    const s = windows.left[t.id]
    if (s === undefined) return undefined
    return Math.max(0, s - Math.floor((now - windows.at) / 1000))
  }
  const overText = windows.minutes === 60 ? T.overHour : T.over.replace('{m}', windows.minutes)

  const rows = (data?.tokens || []).map((t) => ({ ...t, stage: stageOf(t) }))
  const count = (s) => rows.filter((r) => r.stage === s).length
  const shown = filter === 'all' ? rows : rows.filter((r) => r.stage === filter)
  const binCount = data?.bin_count || 0

  return (
    <div className="bp-card">
      <div className="bp-top">
        <div>
          <div className="bp-muted">{acc.name}</div>
          <h1 className="bp-name">{T.title}</h1>
        </div>
        <button type="button" className="bp-btn bp-btn-outline" onClick={onBack}>
          {T.back}
        </button>
      </div>

      {/* date ‹ › */}
      <div className="bx-date">
        <button type="button" aria-label="Previous day" onClick={() => setDate(addDays(date, -1))}>
          ‹
        </button>
        <label>
          <span>{date === today ? T.today : prettyDate(date, lang)}</span>
          <input type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </label>
        <button type="button" aria-label="Next day" disabled={date >= today} onClick={() => setDate(addDays(date, 1))}>
          ›
        </button>
      </div>

      {binCount > 0 && (
        <button type="button" className="bx-binbar" onClick={onOpenBin}>
          <span>🗑 {T.bin.replace('{n}', binCount)}</span>
          <b>{T.openBin} ›</b>
        </button>
      )}

      {/* stage chips */}
      <div className="bx-chips">
        <button type="button" className={'bx-chip' + (filter === 'all' ? ' on' : '')} onClick={() => setFilter('all')}>
          {T.all} <b>{rows.length}</b>
        </button>
        {STAGES.map((s) => (
          <button key={s} type="button" className={`bx-chip st-${s}` + (filter === s ? ' on' : '')} onClick={() => setFilter(s)}>
            {T[s]} <b>{count(s)}</b>
          </button>
        ))}
      </div>

      {msg && <div className="bp-error">{msg}</div>}
      {notice && <div className="bp-success" style={{ padding: '8px 12px', borderRadius: 10, background: '#dcfce7', color: '#166534', fontWeight: 700 }}>{notice}</div>}

      {loading && !data ? (
        <div className="bp-empty">{T.wait}</div>
      ) : rows.length === 0 ? (
        <div className="bp-empty">{T.none}</div>
      ) : shown.length === 0 ? (
        <div className="bp-empty">{T.noneHere}</div>
      ) : (
        <div className="bp-list">
          {shown.map((t) => (
            <div key={t.id} className={`bx-tok st-${t.stage}`}>
              <button type="button" className="bx-tok-main" onClick={() => onOpenToken(t.token_number, t.token_date)}>
                <span className="bx-no">#{t.token_number}</span>
                <span className="bx-who">
                  <b>{t.farmer_name}</b>
                  <small>
                    {t.commodity_name} · {t.vehicle_number || '-'}
                  </small>
                </span>
                <span style={{ display: 'grid', justifyItems: 'end', gap: 3 }}>
                  <small className="bp-muted" style={{ fontSize: 11, maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    📍 {String(t.village || '').trim() || '-'}
                  </small>
                  <span className={`bx-badge st-${t.stage}`}>{T[t.stage]}</span>
                </span>
              </button>

              <Steps T={T} stage={t.stage} />

              <div className="bx-facts">
                {t.auctioned && (
                  <span>
                    {t.buyer_name || '-'} · {inr(t.rate_per_quintal)}
                  </span>
                )}
                <span>
                  {t.total_weight_quintal != null
                    ? `${qtl(t.total_weight_quintal)} ${T.qtl}`
                    : `${T.est} ${qtl(t.estimated_quantity)} ${T.qtl}`}
                </span>
              </div>

              {t.stage === 'weight' &&
                (() => {
                  const left = leftNow(t)
                  if (left !== undefined && left <= 0) {
                    return (
                      <div
                        className="bx-act"
                        style={{ padding: '10px 12px', borderRadius: 12, background: '#f1f5f9', border: '1px solid #cbd5e1', color: '#334155', fontWeight: 700, fontSize: 13.5 }}
                      >
                        🔒 {overText}
                      </div>
                    )
                  }
                  const mins = left === undefined ? null : Math.ceil(left / 60)
                  return (
                    <button
                      type="button"
                      className="bp-btn bp-btn-outline bx-act"
                      style={{ color: '#dc2626', borderColor: '#dc2626' }}
                      onClick={() => {
                        setNotice('')
                        setRefusing(t)
                      }}
                    >
                      ⛔ {T.refuse}
                      {mins != null && ` · ${T.left.replace('{m}', mins)}`}
                    </button>
                  )
                })()}

              {t.stage === 'bill' && (
                <button type="button" className="bp-btn bx-act" onClick={() => onMakeBill(t.token_date, t.id)}>
                  🧾 {T.makeBill}
                </button>
              )}
              {t.stage === 'pending' && (
                <button type="button" className="bp-btn bp-btn-outline bx-act" onClick={onOpenPending}>
                  ⏳ {T.openPending}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {refusing && (
        <RefuseModal
          T={T}
          row={refusing}
          onClose={() => setRefusing(null)}
          onSubmit={async (mode, reason) => {
            try {
              const r = await cancelAuction(acc.token, refusing.id, mode, reason)
              if (r?.ok) {
                setRefusing(null)
                setNotice(mode === 'withdrawn' ? T.doneWithdrawn : T.doneReauction)
                setReload((n) => n + 1)
                return null
              }
              const e = r?.error
              if (e === 'time_over') {
                setRefusing(null)
                setReload((n) => n + 1)
                return null
              }
              return (
                { already_weighed: T.errWeighed, no_auction: T.errNoAuction, not_your_token: T.errNotYours }[e] || T.errServer
              )
            } catch (ex) {
              if (ex.message === 'SESSION_EXPIRED') onExpired()
              return T.errServer
            }
          }}
        />
      )}
    </div>
  )
}

/** "Farmer refused rate": reason + Take back / Auction again */
function RefuseModal({ T, row, onClose, onSubmit }) {
  const [reason, setReason] = useState(null)
  const [note, setNote] = useState('')
  const [mode, setMode] = useState('withdrawn')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function confirm() {
    if (!reason) return setErr(T.pickReason)
    setBusy(true)
    setErr('')
    const full = note.trim() ? `${reason}: ${note.trim()}` : reason
    const e = await onSubmit(mode, full)
    setBusy(false)
    if (e) setErr(e)
  }

  const chip = (on) => ({
    padding: '7px 12px',
    borderRadius: 999,
    border: `1.5px solid ${on ? '#dc2626' : '#cbd5e1'}`,
    background: on ? '#fee2e2' : '#fff',
    color: on ? '#b91c1c' : '#334155',
    fontWeight: 700,
    cursor: 'pointer',
  })

  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: '#fff', borderRadius: 16, padding: 20, width: '100%', maxWidth: 440, maxHeight: '90vh', overflowY: 'auto' }}
      >
        <h3 style={{ margin: 0 }}>
          ⛔ {T.refuse} — #{row.token_number}
        </h3>
        <p style={{ margin: '6px 0 12px', fontWeight: 700 }}>
          {row.farmer_name} · {row.buyer_name || '-'} · ₹{row.rate_per_quintal ?? '-'}/qtl
        </p>
        <div style={{ fontWeight: 800, color: '#475569', marginBottom: 6 }}>{T.reason}</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {T.reasons.map((x) => (
            <button key={x} type="button" style={chip(reason === x)} onClick={() => { setReason(x); setErr('') }}>
              {x}
            </button>
          ))}
        </div>
        <input
          className="bp-input"
          placeholder={T.note}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          style={{ width: '100%', marginTop: 10 }}
        />
        <div style={{ fontWeight: 800, color: '#475569', margin: '14px 0 6px' }}>{T.next}</div>
        {[
          ['withdrawn', T.withdrawn, T.withdrawnSub],
          ['reauction', T.reauction, T.reauctionSub],
        ].map(([v, a, b]) => (
          <label key={v} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '8px 0', cursor: 'pointer' }}>
            <input type="radio" checked={mode === v} onChange={() => setMode(v)} style={{ marginTop: 4 }} />
            <span>
              <b>{a}</b>
              <br />
              <small style={{ color: '#64748b' }}>{b}</small>
            </span>
          </label>
        ))}
        {err && <div className="bp-error">{err}</div>}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 14 }}>
          <button type="button" className="bp-btn bp-btn-outline" onClick={onClose} disabled={busy}>
            {T.close}
          </button>
          <button type="button" className="bp-btn" style={{ background: '#dc2626' }} onClick={confirm} disabled={busy}>
            {busy ? '…' : T.confirm}
          </button>
        </div>
      </div>
    </div>
  )
}

/** Entry → Auction → Weight → Bill */
function Steps({ T, stage }) {
  const n = STEPS_DONE[stage] || 1
  return (
    <div className="bx-steps">
      {T.steps.map((label, i) => (
        <div key={label} className={'bx-step' + (i < n ? ' on' : '') + (i === n ? ' next' : '')}>
          <i>{i < n ? '✓' : i + 1}</i>
          <span>{label}</span>
        </div>
      ))}
    </div>
  )
}