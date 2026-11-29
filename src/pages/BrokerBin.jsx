import { useEffect, useMemo, useState } from 'react'
import { prettyDate } from '../data'
import { fetchBrokerBin } from '../trader/brokerHomeApi'
import './BrokerExtra.css'
import './BrokerBin.css'

// =============================================================================
// Bin (website) — same as the app's Bin (Nov 2026, Token-progress look):
//   my tokens that were not auctioned by Sunday 11:59 PM of their week.
//   • Dates: All (default — Bin fills after Sunday) · Today · This week · From–To
//   • Each token: Entry ✓ → Auction ✗ (missed) → Weight → Bill, token date and
//     the Sunday it went to the Bin
//   • Grouped by week, search. View only — the mandi office can bring one back.
// =============================================================================

const TEXT = {
  en: {
    title: 'Bin',
    back: '← Dashboard',
    note: 'Tokens not auctioned by Sunday 11:59 PM come here. Contact the mandi office to bring one back.',
    search: 'Token no., farmer, crop or vehicle',
    week: 'Week',
    empty: 'The Bin is empty',
    emptyDates: 'No Bin tokens on these dates',
    noneFound: 'No token found',
    inBin: 'In Bin',
    count: 'Tokens in Bin',
    all: 'All',
    today: 'Today',
    thisWeek: 'This week',
    custom: 'Custom',
    from: 'From',
    to: 'To',
    steps: ['Entry', 'Auction', 'Weight', 'Bill'],
    missed: 'Not auctioned',
    tokenDate: 'Token',
    binDate: 'To Bin',
    est: 'Est.',
    qtl: 'qtl',
    contact: 'Not auctioned — contact the mandi office',
    wait: 'Please wait…',
    load: 'Could not load. Please try again',
  },
  hi: {
    title: 'बिन',
    back: '← डैशबोर्ड',
    note: 'रविवार रात 11:59 तक जिनका लिलाव नहीं हुआ, वे टोकन यहाँ आते हैं। वापस लाने के लिए मंडी ऑफिस से संपर्क करें।',
    search: 'टोकन नंबर, किसान, फसल या गाड़ी',
    week: 'हफ़्ता',
    empty: 'बिन खाली है',
    emptyDates: 'इन तारीखों का कोई टोकन बिन में नहीं',
    noneFound: 'कोई टोकन नहीं मिला',
    inBin: 'बिन में',
    count: 'बिन में टोकन',
    all: 'सभी',
    today: 'आज',
    thisWeek: 'इस हफ़्ते',
    custom: 'तारीख चुनें',
    from: 'से',
    to: 'तक',
    steps: ['एंट्री', 'लिलाव', 'तोलाई', 'बिल'],
    missed: 'लिलाव नहीं हुआ',
    tokenDate: 'टोकन',
    binDate: 'बिन में',
    est: 'अनुमानित',
    qtl: 'क्विंटल',
    contact: 'लिलाव नहीं हुआ — मंडी ऑफिस से संपर्क करें',
    wait: 'कृपया रुकें…',
    load: 'नहीं खुला। फिर से कोशिश करें',
  },
  mr: {
    title: 'बिन',
    back: '← डॅशबोर्ड',
    note: 'रविवारी रात्री 11:59 पर्यंत ज्यांचा लिलाव झाला नाही, ते टोकन इथे येतात. परत आणण्यासाठी मंडी ऑफिसशी संपर्क करा.',
    search: 'टोकन नंबर, शेतकरी, पीक किंवा गाडी',
    week: 'आठवडा',
    empty: 'बिन रिकामा आहे',
    emptyDates: 'या तारखांचा कोणताही टोकन बिनमध्ये नाही',
    noneFound: 'टोकन सापडला नाही',
    inBin: 'बिनमध्ये',
    count: 'बिनमधील टोकन',
    all: 'सर्व',
    today: 'आज',
    thisWeek: 'हा आठवडा',
    custom: 'तारीख निवडा',
    from: 'पासून',
    to: 'पर्यंत',
    steps: ['एंट्री', 'लिलाव', 'तोलाई', 'बिल'],
    missed: 'लिलाव झाला नाही',
    tokenDate: 'टोकन',
    binDate: 'बिनमध्ये',
    est: 'अंदाजे',
    qtl: 'क्विंटल',
    contact: 'लिलाव झाला नाही — मंडी ऑफिसशी संपर्क करा',
    wait: 'कृपया थांबा…',
    load: 'उघडले नाही. पुन्हा प्रयत्न करा',
  },
}

const num = (v) => Number(v) || 0
const qtl = (v) => num(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })
const ymd = (d) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return z.toISOString().slice(0, 10)
}
/** Monday of the week of a 'YYYY-MM-DD' date */
const weekStart = (s) => {
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number)
  const x = new Date(y, m - 1, d)
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return ymd(x)
}
const plus6 = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return ymd(new Date(y, m - 1, d + 6))
}

export default function BrokerBin({ lang, acc, onBack, onExpired }) {
  const T = TEXT[lang] || TEXT.en
  const today = ymd(new Date())
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [search, setSearch] = useState('')
  // all | today | week | custom
  const [mode, setMode] = useState('all')
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(today)

  useEffect(() => {
    let alive = true
    fetchBrokerBin(acc.token)
      .then((d) => alive && setRows(d))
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
  }, [acc.token])

  // date range of the chosen mode
  const range = useMemo(() => {
    if (mode === 'today') return [today, today]
    if (mode === 'week') return [weekStart(today), today]
    if (mode === 'custom') return from <= to ? [from, to] : [to, from]
    return null
  }, [mode, from, to, today])

  const inRange = useMemo(
    () =>
      rows.filter((t) => {
        if (!range) return true
        const d = String(t.token_date).slice(0, 10)
        return d >= range[0] && d <= range[1]
      }),
    [rows, range],
  )

  const weeks = useMemo(() => {
    const q = search.trim().toLowerCase()
    const map = new Map()
    for (const t of inRange) {
      if (q) {
        const hay = [t.token_number, t.farmer_name, t.commodity_name, t.vehicle_number].join(' ').toLowerCase()
        if (!hay.includes(q)) continue
      }
      const w = weekStart(t.token_date)
      if (!map.has(w)) map.set(w, [])
      map.get(w).push(t)
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1))
  }, [inRange, search])

  const chip = (k, label) => (
    <button key={k} type="button" className={'bx-chip' + (mode === k ? ' on' : '')} onClick={() => setMode(k)}>
      {label}
    </button>
  )

  return (
    <div className="bp-card">
      <div className="bp-top">
        <div>
          <div className="bp-muted">{acc.name}</div>
          <h1 className="bp-name">🗑 {T.title}</h1>
        </div>
        <button type="button" className="bp-btn bp-btn-outline" onClick={onBack}>
          {T.back}
        </button>
      </div>

      {/* count + date choice */}
      <div className="bn-sum">
        <div className="bn-count">
          <span>{T.count}</span>
          <b>{inRange.length}</b>
        </div>
        <div className="bx-chips">
          {chip('all', T.all)}
          {chip('today', T.today)}
          {chip('week', T.thisWeek)}
          {chip('custom', T.custom)}
        </div>
        {mode === 'custom' && (
          <div className="bn-range">
            <label>
              <span>{T.from}</span>
              <input type="date" className="bp-input" value={from} max={today} onChange={(e) => e.target.value && setFrom(e.target.value)} />
            </label>
            <label>
              <span>{T.to}</span>
              <input type="date" className="bp-input" value={to} max={today} onChange={(e) => e.target.value && setTo(e.target.value)} />
            </label>
          </div>
        )}
        {range && (
          <div className="bp-muted bp-small">
            {range[0] === range[1] ? prettyDate(range[0], lang) : `${prettyDate(range[0], lang)} – ${prettyDate(range[1], lang)}`}
          </div>
        )}
      </div>

      <div className="bx-note">{T.note}</div>
      <input className="bp-input" placeholder={T.search} value={search} onChange={(e) => setSearch(e.target.value)} />

      {msg && <div className="bp-error">{msg}</div>}
      {loading ? (
        <div className="bp-empty">{T.wait}</div>
      ) : weeks.length === 0 ? (
        <div className="bp-empty">
          {rows.length === 0 ? `✓ ${T.empty}` : inRange.length === 0 ? T.emptyDates : T.noneFound}
        </div>
      ) : (
        weeks.map(([w, list]) => (
          <div key={w} className="bx-week">
            <div className="bx-week-head">
              <span>
                {T.week}: {prettyDate(w, lang)} – {prettyDate(plus6(w), lang)}
              </span>
              <b>{list.length}</b>
            </div>
            <div className="bp-list">
              {list.map((t) => (
                <div key={t.id} className="bn-tok">
                  <div className="bn-tok-top">
                    <span className="bx-no bin">#{t.token_number}</span>
                    <span className="bx-who">
                      <b>{t.farmer_name}</b>
                      <small>
                        {t.commodity_name} · {t.vehicle_number || '-'}
                      </small>
                    </span>
                    <span className="bx-badge st-bin">{T.inBin}</span>
                  </div>

                  {/* Entry ✓ → Auction ✗ → Weight → Bill */}
                  <div className="bx-steps">
                    {T.steps.map((label, i) => (
                      <div key={label} className={'bx-step' + (i === 0 ? ' on' : '') + (i === 1 ? ' missed' : '')}>
                        <i>{i === 0 ? '✓' : i === 1 ? '✕' : i + 1}</i>
                        <span>{i === 1 ? T.missed : label}</span>
                      </div>
                    ))}
                  </div>

                  <div className="bx-facts">
                    <span>
                      📅 {T.tokenDate}: {prettyDate(t.token_date, lang)}
                    </span>
                    <span className="bn-red">
                      🗑 {T.binDate}: {prettyDate(plus6(weekStart(t.token_date)), lang)}
                    </span>
                    <span>
                      {T.est} {qtl(t.estimated_quantity)} {T.qtl}
                    </span>
                  </div>
                  <div className="bn-contact">{T.contact}</div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  )
}