import { useEffect, useMemo, useRef, useState } from 'react'
import { inr, prettyDate } from '../data'
import { fetchBuyerDashboard, fetchBuyerToken, fetchBuyerApprovals } from '../trader/traderApi'
import ExportBills from './ExportBills'
import OtaBill from './OtaBill'
import BuyerPurchase from './BuyerPurchase'
import BuyerCancelled from './BuyerCancelled'
import './BrokerPortal.css'
import './BrokerHome.css'
import './FarmerBill.css'

// =============================================================================
// Buyer Dashboard on the website — same as the app's Buyer Dashboard:
//   period (today / 7 days / 30 days / custom) · token search · tiles
//   (bills from brokers, not billed yet, CESS, export) · KPIs · daily trend ·
//   commodity report (my rate vs mandi rate) · brokers (drill-down) ·
//   mandi market rates · recent purchases
//   Live card (top): today's mandi auctions — crop · est. qtl · ₹/q (weighted by est. qtl), every minute
//   Ota Bill tile → OtaBill page (day-wise, commodity-wise, A5 print)
//   Purchase Report tile (A4 register PDF) · Cancelled tokens tile
//   (Nov 2026) Approval: the buyer's helpers Approve ✓ / Deny ✗ each weighed lot in the app
//   → a card with the counts (tap = the lots, denied first) and a line under each lot. Same as the app.
// renderBills(tab, back) shows the bills screens (they live in TraderPortal).
//   Browser Back: every screen is a step in the browser history, so Back goes one
//   screen back (Lot → list → Dashboard). Every new screen opens at the top.
// =============================================================================

const TEXT = {
  en: {
    title: 'Buyer Dashboard',
    live: 'Live today',
    liveSub: 'mandi average · updates every minute',
    back: '← My Accounts',
    backHome: '← Dashboard',
    today: 'Today',
    d7: '7 days',
    d30: '30 days',
    custom: 'Custom',
    from: 'From',
    to: 'To',
    search: 'Token No.',
    find: 'Find',
    badToken: 'Enter a valid token number',
    notFound: 'You did not buy this token on this date',
    bills: 'Bills from brokers',
    billsSub: 'See and print',
    unbilled: 'Not billed yet',
    unbilledSub: '{n} lots waiting',
    allBilled: 'All billed',
    cess: 'CESS bills',
    cessSub: 'Paid / unpaid',
    export: 'Export',
    exportSub: 'Excel / PDF',
    ota: 'Ota Bill',
    otaSub: 'Day-wise, print',
    purchaseRep: 'Purchase Report',
    purchaseRepSub: 'Register PDF',
    cancelled: 'Cancelled tokens',
    cancelledSub: 'Refused / deleted',
    purchase: 'Purchase value',
    lots: 'lots',
    approval: 'Weighing approval',
    approvalSub: 'Your helpers checked the weighing — tap to see each lot',
    approved: 'Approved',
    denied: 'Denied',
    waiting: 'Waiting',
    notChecked: 'Not checked yet',
    qty: 'Quantity weighed',
    est: 'Est.',
    avg: 'Average rate',
    avgSub: 'weighted by quantity',
    sources: 'Sources',
    brokers: 'brokers',
    farmers: 'farmers',
    billedIn: 'Bills received in this period',
    notBilled: 'Goods not billed yet (all time)',
    trend: 'Daily purchases',
    trendSub: 'tap a bar to see that day',
    mix: 'Commodity mix',
    report: 'Commodity report',
    commodity: 'Commodity',
    myRate: 'My avg',
    mandiRate: 'Mandi avg',
    diff: 'vs mandi',
    amount: 'Amount',
    pendingNote: '⏳ = auctioned but not weighed yet (not counted in quantity / amount)',
    brokerList: 'Brokers',
    market: 'Mandi market (all buyers)',
    min: 'Min',
    max: 'Max',
    noMarket: 'No auctions in this period',
    recent: 'Recent purchases',
    viewAll: 'View all',
    none: 'No purchases in this period',
    transferred: 'Transferred',
    notWeighed: 'Not weighed',
    qtl: 'qtl',
    bags: 'bags',
    rate: 'Rate',
    mark: 'Mark',
    farmer: 'Farmer',
    broker: 'Broker',
    vehicle: 'Vehicle',
    weight: 'Weight',
    billedYes: 'On a broker bill',
    billedNo: 'Not billed yet',
    purchases: 'Purchases',
    wait: 'Please wait…',
    expired: 'Your login expired. Please open the account again',
    load: 'Could not load. Please try again',
    token: 'Token',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  },
  hi: {
    title: 'खरीदार डैशबोर्ड',
    live: 'आज लाइव',
    liveSub: 'मंडी औसत · हर मिनट अपडेट',
    back: '← मेरे खाते',
    backHome: '← डैशबोर्ड',
    today: 'आज',
    d7: '7 दिन',
    d30: '30 दिन',
    custom: 'अपनी तारीख',
    from: 'से',
    to: 'तक',
    search: 'टोकन नं.',
    find: 'खोजें',
    badToken: 'सही टोकन नंबर डालें',
    notFound: 'इस तारीख में आपने यह टोकन नहीं खरीदा',
    bills: 'दलालों के बिल',
    billsSub: 'देखें और प्रिंट करें',
    unbilled: 'बिल बाकी',
    unbilledSub: '{n} लॉट बाकी',
    allBilled: 'सब बिल बने',
    cess: 'सेस बिल',
    cessSub: 'भुगतान / बाकी',
    export: 'एक्सपोर्ट',
    exportSub: 'Excel / PDF',
    ota: 'ओटा बिल',
    otaSub: 'दिन अनुसार, प्रिंट',
    purchaseRep: 'खरीद रिपोर्ट',
    purchaseRepSub: 'रजिस्टर PDF',
    cancelled: 'रद्द टोकन',
    cancelledSub: 'मना / हटाए गए',
    purchase: 'कुल खरीद',
    lots: 'लॉट',
    approval: 'माप मंजुरी',
    approvalSub: 'आपके मुनीम ने तौल जांचा — हर लॉट देखने के लिए दबाएं',
    approved: 'मंजूर',
    denied: 'नकार',
    waiting: 'बाकी',
    notChecked: 'अभी जांच बाकी',
    qty: 'तौला गया वजन',
    est: 'अनुमानित',
    avg: 'औसत भाव',
    avgSub: 'वजन के अनुसार',
    sources: 'स्रोत',
    brokers: 'दलाल',
    farmers: 'किसान',
    billedIn: 'इस अवधि में मिले बिल',
    notBilled: 'बिल बाकी माल (सब समय)',
    trend: 'रोज़ की खरीद',
    trendSub: 'उस दिन के लिए बार पर टैप करें',
    mix: 'फसल अनुसार हिस्सा',
    report: 'फसल रिपोर्ट',
    commodity: 'फसल',
    myRate: 'मेरा औसत',
    mandiRate: 'मंडी औसत',
    diff: 'मंडी से',
    amount: 'रकम',
    pendingNote: '⏳ = लिलाव हुआ पर तौल बाकी (वजन / रकम में नहीं गिना)',
    brokerList: 'दलाल',
    market: 'मंडी बाज़ार (सभी खरीदार)',
    min: 'कम',
    max: 'ज़्यादा',
    noMarket: 'इस अवधि में कोई लिलाव नहीं',
    recent: 'हाल की खरीद',
    viewAll: 'सब देखें',
    none: 'इस अवधि में कोई खरीद नहीं',
    transferred: 'ट्रांसफर',
    notWeighed: 'तौल बाकी',
    qtl: 'क्विंटल',
    bags: 'बोरी',
    rate: 'भाव',
    mark: 'मार्क',
    farmer: 'किसान',
    broker: 'दलाल',
    vehicle: 'गाड़ी',
    weight: 'वजन',
    billedYes: 'दलाल के बिल में है',
    billedNo: 'बिल अभी बाकी',
    purchases: 'खरीद',
    wait: 'कृपया रुकें…',
    expired: 'लॉगिन समय खत्म। खाता फिर से खोलें',
    load: 'नहीं खुला। फिर से कोशिश करें',
    token: 'टोकन',
    days: ['सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि', 'रवि'],
  },
  mr: {
    title: 'खरेदीदार डॅशबोर्ड',
    live: 'आज लाइव्ह',
    liveSub: 'मंडी सरासरी · दर मिनिटाला अपडेट',
    back: '← माझी खाती',
    backHome: '← डॅशबोर्ड',
    today: 'आज',
    d7: '7 दिवस',
    d30: '30 दिवस',
    custom: 'स्वतःची तारीख',
    from: 'पासून',
    to: 'पर्यंत',
    search: 'टोकन नं.',
    find: 'शोधा',
    badToken: 'योग्य टोकन नंबर टाका',
    notFound: 'या तारखेला तुम्ही हा टोकन खरेदी केला नाही',
    bills: 'अडत्यांची बिले',
    billsSub: 'पहा आणि प्रिंट करा',
    unbilled: 'बिल बाकी',
    unbilledSub: '{n} लॉट बाकी',
    allBilled: 'सर्व बिल झाले',
    cess: 'सेस बिल',
    cessSub: 'भरले / बाकी',
    export: 'एक्सपोर्ट',
    exportSub: 'Excel / PDF',
    ota: 'ओटा बिल',
    otaSub: 'दिवसानुसार, प्रिंट',
    purchaseRep: 'खरेदी रिपोर्ट',
    purchaseRepSub: 'रजिस्टर PDF',
    cancelled: 'रद्द टोकन',
    cancelledSub: 'नाकारले / काढले',
    purchase: 'एकूण खरेदी',
    lots: 'लॉट',
    approval: 'माप मंजुरी',
    approvalSub: 'तुमच्या मुनीमने वजन तपासले — प्रत्येक लॉट पाहण्यासाठी दाबा',
    approved: 'मंजूर',
    denied: 'नकार',
    waiting: 'बाकी',
    notChecked: 'अजून तपासणी बाकी',
    qty: 'तोललेले वजन',
    est: 'अंदाजे',
    avg: 'सरासरी भाव',
    avgSub: 'वजनानुसार',
    sources: 'स्रोत',
    brokers: 'अडत्या',
    farmers: 'शेतकरी',
    billedIn: 'या कालावधीत आलेली बिले',
    notBilled: 'बिल बाकी माल (सर्व काळ)',
    trend: 'दररोजची खरेदी',
    trendSub: 'त्या दिवसासाठी बारवर टॅप करा',
    mix: 'पिकानुसार वाटा',
    report: 'पीक अहवाल',
    commodity: 'पीक',
    myRate: 'माझी सरासरी',
    mandiRate: 'मंडी सरासरी',
    diff: 'मंडीपेक्षा',
    amount: 'रक्कम',
    pendingNote: '⏳ = लिलाव झाला पण तोल बाकी (वजन / रकमेत मोजले नाही)',
    brokerList: 'अडत्या',
    market: 'मंडी बाजार (सर्व खरेदीदार)',
    min: 'कमी',
    max: 'जास्त',
    noMarket: 'या कालावधीत लिलाव नाही',
    recent: 'अलीकडील खरेदी',
    viewAll: 'सर्व पहा',
    none: 'या कालावधीत खरेदी नाही',
    transferred: 'ट्रान्सफर',
    notWeighed: 'तोल बाकी',
    qtl: 'क्विंटल',
    bags: 'पोती',
    rate: 'भाव',
    mark: 'मार्क',
    farmer: 'शेतकरी',
    broker: 'अडत्या',
    vehicle: 'गाडी',
    weight: 'वजन',
    billedYes: 'अडत्याच्या बिलात आहे',
    billedNo: 'बिल अजून बाकी',
    purchases: 'खरेदी',
    wait: 'कृपया थांबा…',
    expired: 'लॉगिनची वेळ संपली. खाते पुन्हा उघडा',
    load: 'उघडले नाही. पुन्हा प्रयत्न करा',
    token: 'टोकन',
    days: ['सोम', 'मंगळ', 'बुध', 'गुरु', 'शुक्र', 'शनि', 'रवि'],
  },
}

// ------------------------------------------------------------------ helpers
// Remember the open screen in this browser tab, so Refresh stays on the same page
const remember = (k) => {
  try {
    return JSON.parse(sessionStorage.getItem(k) || 'null')
  } catch {
    return null
  }
}
const keep = (k, v) => {
  try {
    if (v == null) sessionStorage.removeItem(k)
    else sessionStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* private window: refresh goes back to the start */
  }
}
const pad = (v) => String(v).padStart(2, '0')
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const parse = (s) => {
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}
const addDays = (s, n) => {
  const d = parse(s)
  d.setDate(d.getDate() + n)
  return ymd(d)
}
const num = (v) => Number(v) || 0
const qtl = (v) => num(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })
const compact = (v) => {
  if (v >= 10000000) return '₹' + (v / 10000000).toFixed(1) + 'Cr'
  if (v >= 100000) return '₹' + (v / 100000).toFixed(1) + 'L'
  if (v >= 1000) return '₹' + Math.round(v / 1000) + 'K'
  if (v <= 0) return ''
  return '₹' + Math.round(v)
}
const PALETTE = ['#0e7490', '#c9852b', '#6a4c93', '#38bdf8', '#b5523b', '#4f6d7a']
const initial = (s) => (String(s || '?').trim().charAt(0) || '?').toUpperCase()

/** totals of a list of lots (only weighed lots count in qty / amount) */
function agg(list) {
  const a = { lots: 0, pending: 0, qty: 0, est: 0, amount: 0 }
  for (const l of list) {
    a.lots += 1
    a.est += num(l.estimated_quantity)
    if (num(l.actual_quintal) > 0) {
      a.qty += num(l.actual_quintal)
      a.amount += num(l.actual_quintal) * num(l.rate_per_quintal)
    } else a.pending += 1
  }
  a.avg = a.qty > 0 ? a.amount / a.qty : 0
  return a
}
function groupBy(list, key) {
  const m = new Map()
  for (const l of list) {
    const k = key(l)
    if (!m.has(k)) m.set(k, [])
    m.get(k).push(l)
  }
  return m
}

// ================================================================== page
export default function BuyerHome({ lang, acc, onBack, backLabel, renderBills }) {
  const T = TEXT[lang] || TEXT.en
  const today = ymd(new Date())
  // screen + period are kept on Refresh (this tab, this account)
  const KEY = `apmc_buyer_view_${acc.account_id || acc.login_id || acc.name}`
  const first = remember(KEY)
  const [period, setPeriod] = useState(() => first?.period || 'today')
  const [from, setFrom] = useState(() => (first?.period && first.period !== 'today' ? first.from : today))
  const [to, setTo] = useState(() => (first?.period && first.period !== 'today' ? first.to : today))
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [reload, setReload] = useState(0)
  const [view, setView] = useState(() => first?.view || { name: 'home' })
  const [live, setLive] = useState([]) // today's mandi auctions by crop
  const [approvals, setApprovals] = useState({}) // token_id → { decision, reason, by, at }

  useEffect(() => {
    // a list of lots is not kept (it can be big) → Refresh opens the dashboard there
    keep(KEY, { view: view.name === 'lots' ? { name: 'home' } : view, period, from, to })
  }, [KEY, view, period, from, to])

  // new screen → start at the top of the page
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [view])

  // lists of lots are kept here (not in the browser history — they can be big)
  const lotsRef = useRef({})

  // browser Back / Forward → show the screen saved in that history step
  useEffect(() => {
    const st = window.history.state || {}
    if (!st.by) {
      if (view.name !== 'home') {
        // opened after Refresh on a sub screen: Back should go to the Dashboard
        window.history.replaceState({ ...st, by: { name: 'home' } }, '')
        window.history.pushState({ ...st, by: view }, '')
      } else {
        window.history.replaceState({ ...st, by: view }, '')
      }
    }
    const onPop = (e) => {
      let v = e.state?.by || { name: 'home' }
      if (v.name === 'lots') {
        const lots = lotsRef.current[v.key]
        v = lots ? { ...v, lots } : { name: 'home' }
      }
      setView(v)
      if (v.name === 'home') setReload((n) => n + 1)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** open a screen (adds a step to the browser history) */
  const go = (v) => {
    let saved = v
    if (v.name === 'lots') {
      const key = String(Date.now())
      lotsRef.current[key] = v.lots
      saved = { name: 'lots', title: v.title, approval: v.approval, key }
    }
    window.history.pushState({ ...(window.history.state || {}), by: saved }, '')
    setView(v)
  }

  /** leaving this account → forget its screen */
  function leave() {
    keep(KEY, null)
    onBack()
  }

  // live average: today's auctions of the whole mandi, every minute
  useEffect(() => {
    let alive = true
    const load = () =>
      fetchBuyerDashboard(acc.token, today, today)
        .then((d) => alive && d?.ok && setLive(d.market || []))
        .catch(() => {}) // the card just keeps the last numbers
    load()
    const timer = setInterval(load, 60000)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [acc.token, today])

  function expired() {
    alert(T.expired)
    leave()
  }

  useEffect(() => {
    let alive = true
    setLoading(true)
    setMsg('')
    fetchBuyerDashboard(acc.token, from, to)
      .then((d) => {
        if (!alive) return
        if (d?.ok) setData(d)
        else setMsg(T.load)
      })
      .catch((e) => {
        if (!alive) return
        if (e.message === 'SESSION_EXPIRED') expired()
        else setMsg(T.load)
      })
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acc.token, from, to, reload])

  // helpers' Approve / Deny on my lots of these dates (nothing yet → empty, no error shown)
  useEffect(() => {
    let alive = true
    fetchBuyerApprovals(acc.token, from, to)
      .then((rows) => alive && setApprovals(Object.fromEntries(rows.map((r) => [r.token_id, r]))))
      .catch(() => alive && setApprovals({}))
    return () => {
      alive = false
    }
  }, [acc.token, from, to, reload])

  function choose(p) {
    setPeriod(p)
    if (p === 'custom') return
    setTo(today)
    setFrom(p === 'today' ? today : addDays(today, p === 'd7' ? -6 : -29))
  }
  /** ← buttons on the screens: same as the browser Back button */
  const home = () => {
    const by = window.history.state?.by
    if (by && by.name !== 'home') {
      window.history.back() // the popstate above shows the previous screen
      return
    }
    setView({ name: 'home' })
    setReload((n) => n + 1)
  }

  // ---- sub screens
  if (['bills', 'unbilled', 'cess'].includes(view.name)) return renderBills(view.name, home)
  if (view.name === 'export') return <ExportBills buyer lang={lang} acc={acc} onBack={home} onExpired={expired} />
  if (view.name === 'ota') return <OtaBill lang={lang} acc={acc} onBack={home} onExpired={expired} />
  if (view.name === 'purchase') return <BuyerPurchase lang={lang} acc={acc} onBack={home} onExpired={expired} />
  if (view.name === 'cancelled') return <BuyerCancelled lang={lang} acc={acc} onBack={home} onExpired={expired} />
  if (view.name === 'token')
    return <LotDetail T={T} lang={lang} acc={acc} number={view.number} date={view.date} onBack={home} onExpired={expired} />
  if (view.name === 'lots')
    return (
      <LotList
        T={T}
        lang={lang}
        title={view.title}
        lots={view.lots}
        approval={!!view.approval}
        onBack={home}
        onOpen={(l) => go({ name: 'token', number: l.token_number, date: l.token_date })}
      />
    )

  const allLots = data?.lots || []
  const lots = allLots
    .filter((l) => l.token_date >= from && l.token_date <= to)
    .map((l) => (approvals[l.token_id] ? { ...l, approval: approvals[l.token_id] } : l))

  return (
    <div className="bh">
      <div className="bh-head by-head">
        <div className="bh-head-top">
          <div>
            <div className="bh-kicker">{T.title}</div>
            <h1>{data?.me || acc.name}</h1>
            <div className="bh-sub">{acc.mandi_name}</div>
          </div>
          <button type="button" className="bh-ghost" onClick={leave}>
            {backLabel || T.back}
          </button>
        </div>
        <div className="by-periods">
          {['today', 'd7', 'd30', 'custom'].map((p) => (
            <button key={p} type="button" className={period === p ? 'on' : ''} onClick={() => choose(p)}>
              {T[p]}
            </button>
          ))}
        </div>
        {period === 'custom' && (
          <div className="bh-tools">
            <label className="by-date">
              <span>{T.from}</span>
              <input type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} />
            </label>
            <label className="by-date">
              <span>{T.to}</span>
              <input type="date" value={to} min={from} max={today} onChange={(e) => e.target.value && setTo(e.target.value)} />
            </label>
          </div>
        )}
        <TokenSearch T={T} defaultDate={to} onFind={(number, date) => go({ name: 'token', number, date })} />
      </div>

      {msg && <div className="bp-error">{msg}</div>}

      <LiveCard T={T} rows={live} />

      <div className="bh-tiles by-tiles">
        {[
          { k: 'bills', icon: '🧾', title: T.bills, sub: T.billsSub },
          {
            k: 'unbilled',
            icon: '⏳',
            title: T.unbilled,
            sub: num(data?.unbilled?.count) > 0 ? T.unbilledSub.replace('{n}', data.unbilled.count) : T.allBilled,
            badge: num(data?.unbilled?.count),
          },
          { k: 'cess', icon: '🏛', title: T.cess, sub: T.cessSub },
          { k: 'ota', icon: '📋', title: T.ota, sub: T.otaSub },
          { k: 'purchase', icon: '📑', title: T.purchaseRep, sub: T.purchaseRepSub },
          { k: 'cancelled', icon: '❌', title: T.cancelled, sub: T.cancelledSub },
          { k: 'export', icon: '⬇', title: T.export, sub: T.exportSub },
        ].map((t) => (
          <button key={t.k} type="button" className={'bh-tile by-tile-' + t.k} onClick={() => go({ name: t.k })}>
            <span className="bh-tile-icon by-emoji">
              {t.icon}
              {t.badge > 0 && <b>{t.badge}</b>}
            </span>
            <span className="bh-tile-title">{t.title}</span>
            <span className="bh-tile-sub">{t.sub}</span>
          </button>
        ))}
      </div>

      {loading && !data ? (
        <div className="bp-card bp-empty">{T.wait}</div>
      ) : data ? (
        <Body T={T} lang={lang} data={data} lots={lots} allLots={allLots} from={from} to={to} setView={go} pickDay={(d) => {
          setPeriod('custom')
          setFrom(d)
          setTo(d)
        }} />
      ) : null}
    </div>
  )
}

// ------------------------------------------------------------------ live average (compact)
function LiveCard({ T, rows }) {
  if (!rows.length) return null
  return (
    <div className="bp-card" style={{ padding: '10px 14px', margin: '10px 0' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <span style={{ width: 8, height: 8, borderRadius: 8, background: '#16a34a', boxShadow: '0 0 0 3px #16a34a33' }} />
        <b style={{ fontSize: 14 }}>{T.live}</b>
        <span className="bp-muted bp-small">· {T.liveSub}</span>
      </div>
      {rows.map((m) => (
        <div
          key={m.commodity_name}
          style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '4px 0', borderTop: '1px solid var(--bp-line, #e5eef0)', fontSize: 14 }}
        >
          <b style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.commodity_name}</b>
          <span className="bp-muted">
            {T.est} {qtl(m.est)} {T.qtl}
          </span>
          <b style={{ minWidth: 90, textAlign: 'right' }}>{inr(Math.round(num(m.est_rate ?? m.avg_rate)))}/q</b>
        </div>
      ))}
    </div>
  )
}

// ------------------------------------------------------------------ token search
function TokenSearch({ T, defaultDate, onFind }) {
  const [q, setQ] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [err, setErr] = useState('')
  useEffect(() => setDate(defaultDate), [defaultDate])
  return (
    <>
      <form
        className="bh-tools by-search"
        onSubmit={(e) => {
          e.preventDefault()
          const n = parseInt(q, 10)
          if (!n || n < 1) return setErr(T.badToken)
          setErr('')
          onFind(n, date)
        }}
      >
        <div className="by-date-box">
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </div>
        <div className="bh-search">
          <span>#</span>
          <input value={q} onChange={(e) => setQ(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder={T.search} />
          <button type="submit">{T.find}</button>
        </div>
      </form>
      {err && <div className="bh-err">{err}</div>}
    </>
  )
}

// ------------------------------------------------------------------ dashboard body
function Body({ T, lang, data, lots, allLots, from, to, setView, pickDay }) {
  const total = useMemo(() => agg(lots), [lots])
  const brokerCount = new Set(lots.map((l) => l.broker_id)).size
  const farmerCount = new Set(lots.map((l) => String(l.farmer_name || '').trim().toLowerCase())).size

  // daily trend (data window, max 31 bars)
  const days = useMemo(() => {
    const start = data.data_from > addDays(to, -30) ? data.data_from : addDays(to, -30)
    const out = []
    for (let d = start; d <= to; d = addDays(d, 1)) out.push({ date: d, amount: 0 })
    const by = Object.fromEntries(out.map((x) => [x.date, x]))
    for (const l of allLots) if (by[l.token_date]) by[l.token_date].amount += num(l.actual_quintal) * num(l.rate_per_quintal)
    return out
  }, [allLots, data.data_from, to])
  const max = Math.max(0, ...days.map((d) => d.amount))

  const byComm = useMemo(() => [...groupBy(lots, (l) => l.commodity_name)].map(([k, v]) => ({ name: k, a: agg(v), lots: v })).sort((x, y) => y.a.amount - x.a.amount), [lots])
  const byBroker = useMemo(
    () => [...groupBy(lots, (l) => l.broker_id)].map(([k, v]) => ({ id: k, name: v[0].broker_name, a: agg(v), lots: v, comms: [...new Set(v.map((l) => l.commodity_name))] })).sort((x, y) => y.a.amount - x.a.amount),
    [lots],
  )
  const market = Object.fromEntries((data.market || []).map((m) => [m.commodity_name, m]))
  const recent = lots.slice(0, 8)

  if (lots.length === 0) {
    return (
      <>
        <Money T={T} data={data} />
        <div className="bp-card bp-empty">{T.none}</div>
        <Market T={T} data={data} />
      </>
    )
  }

  return (
    <>
      <div className="bp-card bh-sales">
        <div className="bh-hero">
          <div className="bh-hero-top">
            <span>{T.purchase}</span>
            <span className="bh-pill">{from === to ? prettyDate(from, lang) : `${prettyDate(from, lang)} – ${prettyDate(to, lang)}`}</span>
          </div>
          <div className="bh-hero-amt">{inr(total.amount)}</div>
          <div className="bh-hero-change">
            {total.lots} {T.lots}
            {total.pending > 0 ? ` · ⏳ ${total.pending}` : ''}
          </div>
        </div>
        <div className="bh-kpis">
          <div className="bh-kpi">
            <b>
              {qtl(total.qty)} {T.qtl}
            </b>
            <span>
              {T.qty} · {T.est} {qtl(total.est)}
            </span>
          </div>
          <div className="bh-kpi">
            <b>{inr(total.avg)}/q</b>
            <span>
              {T.avg} · {T.avgSub}
            </span>
          </div>
          <div className="bh-kpi">
            <b>{brokerCount}</b>
            <span>{T.brokers}</span>
          </div>
          <div className="bh-kpi">
            <b>{farmerCount}</b>
            <span>{T.farmers}</span>
          </div>
        </div>

        <div className="bh-section">
          {T.trend} <span>· {T.trendSub}</span>
        </div>
        <div className="bh-chart">
          {days.map((d) => {
            const sel = d.date >= from && d.date <= to
            const h = d.amount > 0 && max > 0 ? Math.max(4, (d.amount / max) * 120) : 3
            const wd = (parse(d.date).getDay() + 6) % 7
            return (
              <button key={d.date} type="button" className={'bh-bar' + (sel ? ' sel' : '')} onClick={() => pickDay(d.date)}>
                <span className="bh-bar-val">{days.length <= 10 ? compact(d.amount) : ''}</span>
                <span className="bh-bar-fill" style={{ height: h }} />
                {days.length <= 10 && <span className="bh-bar-day">{T.days[wd]}</span>}
                <span className="bh-bar-num">{parse(d.date).getDate()}</span>
              </button>
            )
          })}
        </div>

        <div className="bh-section">{T.mix}</div>
        <div className="bh-share">
          {byComm.map((c, i) => (
            <span key={c.name} style={{ flex: Math.max(1, Math.round((c.a.amount / (total.amount || 1)) * 1000)), background: PALETTE[i % PALETTE.length] }} />
          ))}
        </div>
        {byComm.map((c, i) => (
          <div key={c.name} className="bh-comm">
            <i style={{ background: PALETTE[i % PALETTE.length] }} />
            <div className="bh-comm-main">
              <b>{c.name}</b>
              <span>
                {qtl(c.a.qty)} {T.qtl} · {c.a.lots} {T.lots}
              </span>
            </div>
            <div className="bh-comm-amt">
              <b>{inr(c.a.amount)}</b>
              <span style={{ color: PALETTE[i % PALETTE.length] }}>{total.amount > 0 ? ((c.a.amount / total.amount) * 100).toFixed(1) : 0}%</span>
            </div>
          </div>
        ))}
      </div>

      <Money T={T} data={data} />

      {/* commodity report: my rate vs mandi rate */}
      <div className="bp-card bh-summary">
        <div className="bh-section">{T.report}</div>
        <div className="bh-table">
          <div className="bh-tr bh-th by-tr">
            <span>{T.commodity}</span>
            <span>{T.amount}</span>
            <span>{T.myRate}</span>
            <span>{T.mandiRate}</span>
            <span>{T.diff}</span>
          </div>
          {byComm.map((c) => {
            const m = market[c.name]
            const diff = m && num(m.avg_rate) > 0 && c.a.avg > 0 ? ((c.a.avg - num(m.avg_rate)) / num(m.avg_rate)) * 100 : null
            return (
              <button key={c.name} type="button" className="bh-tr by-tr" onClick={() => setView({ name: 'lots', title: c.name, lots: c.lots })}>
                <span>
                  <b>{c.name}</b>
                  <small>
                    {c.a.lots} {T.lots}
                    {c.a.pending ? ` · ⏳ ${c.a.pending}` : ''} · {qtl(c.a.qty)} {T.qtl}
                  </small>
                </span>
                <span>{inr(c.a.amount)}</span>
                <span>{c.a.avg > 0 ? inr(c.a.avg) : '-'}</span>
                <span>{m ? inr(num(m.avg_rate)) : '-'}</span>
                <span className={diff == null ? '' : diff <= 0 ? 'by-good' : 'by-bad'}>{diff == null ? '-' : `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}%`}</span>
              </button>
            )
          })}
        </div>
        <div className="bp-muted bp-small by-note">{T.pendingNote}</div>
      </div>

      {/* brokers */}
      <div className="bp-card bh-summary">
        <div className="bh-section">{T.brokerList}</div>
        <div className="bp-list">
          {byBroker.map((b) => (
            <button key={b.id} type="button" className="bp-row pb-farmer" onClick={() => setView({ name: 'lots', title: b.name, lots: b.lots })}>
              <span className="tp-avatar by-av">{initial(b.name)}</span>
              <div className="bp-row-main">
                <div className="bp-row-who">{b.name}</div>
                <div className="bp-muted bp-small">
                  {b.a.lots} {T.lots} · {qtl(b.a.qty)} {T.qtl} · {b.comms.join(', ')}
                </div>
              </div>
              <div className="bp-row-amt">
                {inr(b.a.amount)}
                <div className="bp-muted bp-small">{total.amount > 0 ? ((b.a.amount / total.amount) * 100).toFixed(1) : 0}%</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <ApprovalCard T={T} lots={lots} setView={setView} />

      <Market T={T} data={data} />

      {/* recent purchases */}
      <div className="bp-card bh-summary">
        <div className="bh-section by-sec-row">
          {T.recent}
          {lots.length > recent.length && (
            <button type="button" className="tp-link" onClick={() => setView({ name: 'lots', title: T.purchases, lots })}>
              {T.viewAll} ({lots.length})
            </button>
          )}
        </div>
        <LotRows T={T} lang={lang} lots={recent} onOpen={(l) => setView({ name: 'token', number: l.token_number, date: l.token_date })} />
      </div>
    </>
  )
}

function Money({ T, data }) {
  return (
    <div className="by-money">
      <div>
        <span>{T.billedIn}</span>
        <b>{inr(data.billed?.amount)}</b>
        <small>{num(data.billed?.count)} 🧾</small>
      </div>
      <div className={num(data.unbilled?.count) > 0 ? 'warn' : ''}>
        <span>{T.notBilled}</span>
        <b>{inr(data.unbilled?.amount)}</b>
        <small>
          {num(data.unbilled?.count)} {T.lots}
        </small>
      </div>
    </div>
  )
}

function Market({ T, data }) {
  const rows = data.market || []
  return (
    <div className="bp-card bh-summary">
      <div className="bh-section">{T.market}</div>
      {rows.length === 0 ? (
        <div className="bp-empty">{T.noMarket}</div>
      ) : (
        <div className="bh-table">
          <div className="bh-tr bh-th by-tr">
            <span>{T.commodity}</span>
            <span>{T.lots}</span>
            <span>{T.min}</span>
            <span>{T.mandiRate}</span>
            <span>{T.max}</span>
          </div>
          {rows.map((m) => (
            <div key={m.commodity_name} className="bh-tr by-tr by-static">
              <span>
                <b>{m.commodity_name}</b>
                <small>
                  {T.est} {qtl(m.est)} {T.qtl}
                </small>
              </span>
              <span>{m.lots}</span>
              <span>{inr(m.min_rate)}</span>
              <span>
                <b>{inr(Math.round(num(m.avg_rate)))}</b>
              </span>
              <span>{inr(m.max_rate)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ------------------------------------------------------------------ approval (Nov 2026)
const apTime = (iso) => {
  const d = iso ? new Date(iso) : null
  return d && !isNaN(d) ? d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : ''
}

/** ✓ Approved · Ramesh 2:15 pm  /  ✗ Denied · Ramesh 2:15 pm — weight less  /  ⏳ Not checked yet */
function ApprovalLine({ T, a, showWaiting = false }) {
  if (!a) return showWaiting ? <div className="bp-small" style={{ color: '#b45309', fontWeight: 700 }}>⏳ {T.notChecked}</div> : null
  const ok = a.decision === 'approved'
  return (
    <div className="bp-small" style={{ color: ok ? '#15803d' : '#b91c1c', fontWeight: 700 }}>
      {ok ? '✓' : '✗'} {ok ? T.approved : T.denied} · {a.by || ''} {apTime(a.at)}
      {!ok && a.reason ? ` — ${a.reason}` : ''}
    </div>
  )
}

/** "माप मंजुरी" card — shows only when a helper has checked something in these dates */
function ApprovalCard({ T, lots, setView }) {
  const weighed = lots.filter((l) => num(l.actual_quintal) > 0)
  if (!weighed.some((l) => l.approval)) return null
  const ok = weighed.filter((l) => l.approval?.decision === 'approved').length
  const no = weighed.filter((l) => l.approval?.decision === 'denied').length
  const wait = weighed.length - ok - no
  // denied first, then waiting, then approved
  const rank = (l) => (l.approval?.decision === 'denied' ? 0 : l.approval ? 2 : 1)
  const sorted = [...weighed].sort((a, b) => rank(a) - rank(b) || String(b.token_date).localeCompare(String(a.token_date)) || b.token_number - a.token_number)
  const part = (icon, n, label, color) => (
    <div style={{ flex: 1, textAlign: 'center' }}>
      <div style={{ fontSize: 22, fontWeight: 900, color }}>
        {icon} {n}
      </div>
      <div className="bp-muted bp-small">{label}</div>
    </div>
  )
  return (
    <button
      type="button"
      className="bp-card"
      style={{ width: '100%', textAlign: 'left', cursor: 'pointer', border: '1.5px solid #f9a8d4', font: 'inherit' }}
      onClick={() => setView({ name: 'lots', title: T.approval, lots: sorted, approval: true })}
    >
      <div className="bh-section by-sec-row">
        <span>✅ {T.approval}</span>
        <span className="bp-muted">›</span>
      </div>
      <div className="bp-muted bp-small" style={{ marginBottom: 10 }}>
        {T.approvalSub}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        {part('✓', ok, T.approved, '#15803d')}
        {part('✗', no, T.denied, '#b91c1c')}
        {part('⏳', wait, T.waiting, '#b45309')}
      </div>
    </button>
  )
}

function LotRows({ T, lang, lots, onOpen, showWaiting = false }) {
  return (
    <div className="bp-list">
      {lots.map((l) => {
        const weighed = num(l.actual_quintal) > 0
        return (
          <button key={l.token_id} type="button" className="bp-row" onClick={() => onOpen(l)}>
            <div className="bp-row-main">
              <div className="bp-row-no">
                #{l.token_number} — {l.commodity_name}
                {l.transferred && <span className="bp-tag">{T.transferred}</span>}
              </div>
              <div className="bp-muted bp-small">
                {prettyDate(l.token_date, lang)} · {l.farmer_name || '-'} · {T.broker}: {l.broker_name}
              </div>
              <div className="bp-muted bp-small">
                {weighed ? `${qtl(l.actual_quintal)} ${T.qtl}` : `⏳ ${T.notWeighed} (${T.est} ${qtl(l.estimated_quantity)})`} × {inr(l.rate_per_quintal)}
                {l.quality_mark ? ` · ${T.mark} ${l.quality_mark}` : ''}
              </div>
              {weighed && <ApprovalLine T={T} a={l.approval} showWaiting={showWaiting} />}
            </div>
            <div className="bp-row-amt">{weighed ? inr(num(l.actual_quintal) * num(l.rate_per_quintal)) : '⏳'}</div>
          </button>
        )
      })}
    </div>
  )
}

function LotList({ T, lang, title, lots, onBack, onOpen, approval = false }) {
  const a = agg(lots)
  return (
    <div className="bp-card">
      <div className="bp-top">
        <div>
          <div className="bp-muted">{T.purchases}</div>
          <h1 className="bp-name">{title}</h1>
          <div className="bp-muted bp-small">
            {a.lots} {T.lots} · {qtl(a.qty)} {T.qtl} · {inr(a.amount)} · {T.avg} {inr(a.avg)}
          </div>
        </div>
        <button type="button" className="bp-btn bp-btn-outline" onClick={onBack}>
          {T.backHome}
        </button>
      </div>
      <LotRows T={T} lang={lang} lots={lots} onOpen={onOpen} showWaiting={approval} />
    </div>
  )
}

function LotDetail({ T, lang, acc, number, date, onBack, onExpired }) {
  const [d, setD] = useState(null)
  const [msg, setMsg] = useState('')
  useEffect(() => {
    let alive = true
    fetchBuyerToken(acc.token, number, date)
      .then((r) => alive && (r?.ok ? setD(r) : setMsg(T.notFound)))
      .catch((e) => {
        if (!alive) return
        if (e.message === 'SESSION_EXPIRED') onExpired()
        else setMsg(T.load)
      })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acc.token, number, date])

  const row = (label, value) => (
    <div className="bh-info" key={label}>
      <span>{label}</span>
      <b>{value ?? '-'}</b>
    </div>
  )

  return (
    <div className="bp-card">
      <div className="bp-top">
        <div>
          <div className="bp-muted">{prettyDate(date, lang)}</div>
          <h1 className="bp-name">
            {T.token} #{number}
          </h1>
        </div>
        <button type="button" className="bp-btn bp-btn-outline" onClick={onBack}>
          ←
        </button>
      </div>
      {msg ? (
        <div className="bp-error">{msg}</div>
      ) : !d ? (
        <div className="bp-empty">{T.wait}</div>
      ) : (
        <>
          <span className={'tp-status ' + (d.billed ? 'paid' : 'unpaid')}>{d.billed ? T.billedYes : T.billedNo}</span>
          <div className="bh-block entry" style={{ marginTop: 12 }}>
            {row(T.commodity, d.commodity_name)}
            {row(T.farmer, d.farmer_name)}
            {row(T.broker, d.broker_name)}
            {row(T.vehicle, d.vehicle_number)}
            {row(T.est, `${qtl(d.estimated_quantity)} ${T.qtl}`)}
          </div>
          <div className="bh-block auction">
            {row(T.rate, inr(d.rate_per_quintal))}
            {row(T.mark, d.quality_mark)}
          </div>
          {d.total_weight_quintal != null ? (
            <div className="bh-block weight">
              {row(T.bags, d.number_of_bags)}
              {row(T.weight, `${qtl(d.total_weight_quintal)} ${T.qtl}`)}
              <div className="bh-info total">
                <span>{T.amount}</span>
                <b>{inr(d.amount)}</b>
              </div>
            </div>
          ) : (
            <div className="bh-note">⏳ {T.notWeighed}</div>
          )}
        </>
      )}
    </div>
  )
}