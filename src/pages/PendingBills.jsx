import { useEffect, useMemo, useState } from 'react'
import { inr, prettyDate } from '../data'
import {
  fetchPendingFarmers, removePending, makeFarmerBill, fetchBillSettings, previewFarmerBill,
  editFarmerName, fetchFarmerNameInfo, editFarmerVillage,
} from '../trader/brokerHomeApi'
import { UtraiLine, AdvanceModal, ConfirmModal, lineUtrai, missingCrops, roundRupees } from './BillSteps'
import { printFarmerBill, farmerBillsHtml } from '../trader/farmerBillPrint'
import './FarmerBill.css'
import './BrokerExtra.css'

// =============================================================================
// Pending bills (website) — same as the app:
//   1. list of farmers with tokens waiting (date filter + name search).
//      Tokens of the same farmer (same name + same phone) are put together.
//   2. Customize: tick any tokens — split a farmer's tokens, or put tokens of
//      different farmers into one bill (then choose whose name it is in)
//   3. bill screen: tick tokens (Utrai = the crop's FIXED rate TODAY, nothing to
//      type), remove a token from Pending, Generate Bill: Advance (if the mandi's
//      switch is ON) → payment mode → check & Confirm → print. One bill = one date.
//   4. in the Confirm screen the farmer NAME can be changed ONCE (then only admin);
//      the old name shows as a small grey line.
// =============================================================================

const TEXT = {
  en: {
    title: 'Pending bills',
    back: '← Dashboard',
    customize: 'Customize',
    customizeSub: 'Split a farmer’s tokens, or put tokens of different farmers into one bill',
    customizeOn: 'Tick the tokens for one bill',
    customizeDone: 'Done',
    makeOne: '{n} tokens → one bill',
    pickAll: 'All of this farmer',
    customTitle: 'Custom bill',
    billFor: 'Bill in the name of',
    billForNote: 'This bill has tokens of different farmers',
    backList: '← Pending bills',
    allDates: 'All dates',
    search: 'Search farmer name',
    none: 'No pending bills',
    noneFound: 'No farmer found for this date / name',
    tokens: 'tokens',
    qtl: 'qtl',
    select: 'Tick the tokens for this bill',
    gross: 'Gross',
    saved: 'Saved deduction',
    deduction: 'Deduction (only one)',
    perQtl: '₹/qtl',
    locked: 'locked',
    utrai: 'Utrai (Fodai)',
    mapai: 'Mapai (Tolai)',
    hamali: 'Hamali',
    net: 'Net payable',
    remove: 'Remove from Pending',
    removeAsk: 'Remove token #{n} from Pending? (No bill is made.)',
    grandGross: 'Gross of ticked tokens',
    grandDed: 'Utrai',
    grandNet: 'Net payable',
    generate: 'Generate Bill',
    payTitle: 'Payment mode',
    payNote: 'This is printed on the bill',
    cash: 'Cash',
    rtgs: 'Bank transfer',
    chequeW: 'Cheque',
    upiW: 'UPI / PhonePe / GPay',
    otherW: 'Other',
    chequeNo: 'Cheque number',
    bank: 'Bank name',
    otherNote: 'How is it paid? (e.g. NEFT)',
    makeIt: 'Make bill',
    backModes: '← Other mode',
    cancel: 'Cancel',
    wait: 'Please wait…',
    made: 'Bill made',
    billNo: 'Bill No.',
    print: 'Print bill',
    popup: 'Allow pop-ups for this website to print the bill',
    pickOne: 'Tick at least one token',
    needCharge: 'Enter Utrai, Mapai or Hamali for every ticked token',
    load: 'Could not load. Please try again',
    tokenWord: 'Token',
    oldName: 'Old name',
    errors: {
      already_billed: 'Bill already made for this token',
      no_auction: 'Auction pending for this token',
      no_weight: 'Weighing pending for this token',
      bad_name: 'Choose whose name the bill is in',
      no_mode: 'Choose how the farmer is paid',
      no_note: 'Write how it is paid',
      no_charge: 'Enter Utrai, Mapai or Hamali for every ticked token',
      no_utrai: 'Utrai rate not set for {c} — ask the Mandi Admin to set it in Commodities',
      two_dates: 'One bill = tokens of ONE date only. Untick the other date\'s tokens and make a separate bill.',
      bad_advance: 'Advance cannot be more than the bill amount',
      server: 'Server error. Please try again',
    },
  },
  hi: {
    title: 'पेंडिंग बिल',
    back: '← डैशबोर्ड',
    customize: 'कस्टमाइज़',
    customizeSub: 'किसान के टोकन अलग करें, या अलग-अलग किसानों के टोकन एक बिल में डालें',
    customizeOn: 'एक बिल के टोकन पर टिक करें',
    customizeDone: 'बंद करें',
    makeOne: '{n} टोकन → एक बिल',
    pickAll: 'इस किसान के सभी',
    customTitle: 'कस्टम बिल',
    billFor: 'बिल किसके नाम पर?',
    billForNote: 'इस बिल में अलग-अलग किसानों के टोकन हैं',
    backList: '← पेंडिंग बिल',
    allDates: 'सभी दिनांक',
    search: 'किसान का नाम खोजें',
    none: 'कोई पेंडिंग बिल नहीं',
    noneFound: 'इस दिनांक / नाम का कोई किसान नहीं मिला',
    tokens: 'टोकन',
    qtl: 'क्विंटल',
    select: 'इस बिल के टोकन पर टिक करें',
    gross: 'कुल',
    saved: 'सेव की गई कटौती',
    deduction: 'कटौती चुनें (केवल एक)',
    perQtl: '₹/क्विंटल',
    locked: 'बंद',
    utrai: 'उतराई (फोडाई)',
    mapai: 'मापाई (तोलाई)',
    hamali: 'हमाली',
    net: 'देय रकम',
    remove: 'पेंडिंग से हटाएं',
    removeAsk: 'टोकन #{n} पेंडिंग से हटाएं? (बिल नहीं बनेगा।)',
    grandGross: 'टिक किए टोकन की कुल रकम',
    grandDed: 'उतराई',
    grandNet: 'देय रकम',
    generate: 'बिल बनाएं',
    payTitle: 'भुगतान कैसे?',
    payNote: 'यह बिल पर छपेगा',
    cash: 'नगद',
    rtgs: 'बैंक ट्रांसफर',
    chequeW: 'चेक',
    upiW: 'UPI / PhonePe / GPay',
    otherW: 'दूसरा',
    chequeNo: 'चेक नंबर',
    bank: 'बैंक का नाम',
    otherNote: 'भुगतान कैसे? (जैसे NEFT)',
    makeIt: 'बिल बनाएं',
    backModes: '← दूसरा तरीका',
    cancel: 'रद्द करें',
    wait: 'कृपया रुकें…',
    made: 'बिल बन गया',
    billNo: 'बिल नं.',
    print: 'बिल प्रिंट करें',
    popup: 'बिल प्रिंट के लिए इस वेबसाइट के पॉप-अप चालू करें',
    pickOne: 'कम से कम एक टोकन चुनें',
    needCharge: 'चुने गए हर टोकन के लिए उतराई / मापाई / हमाली में से एक डालें',
    load: 'नहीं खुला। फिर से कोशिश करें',
    tokenWord: 'टोकन',
    oldName: 'पुराना नाम',
    errors: {
      already_billed: 'इस टोकन का बिल बन चुका है',
      no_auction: 'लिलाव अभी बाकी है',
      no_weight: 'तोलाई अभी बाकी है',
      bad_name: 'बिल किसके नाम पर है, चुनें',
      no_mode: 'भुगतान का तरीका चुनें',
      no_note: 'भुगतान कैसे हुआ, लिखें',
      no_charge: 'चुने गए हर टोकन के लिए उतराई / मापाई / हमाली में से एक डालें',
      no_utrai: 'उतराई दर तय नहीं: {c} — मंडी एडमिन से Commodities में दर डलवाएं',
      two_dates: 'एक बिल में एक ही तारीख के टोकन। दूसरी तारीख के टोकन की टिक हटाकर अलग बिल बनाएं।',
      bad_advance: 'ॲडव्हांस बिल की रकम से ज़्यादा नहीं',
      server: 'सर्वर त्रुटि। फिर से कोशिश करें',
    },
  },
  mr: {
    title: 'पेंडिंग बिल',
    back: '← डॅशबोर्ड',
    customize: 'कस्टमाइझ',
    customizeSub: 'शेतकऱ्याचे टोकन वेगळे करा, किंवा वेगवेगळ्या शेतकऱ्यांचे टोकन एका बिलात टाका',
    customizeOn: 'एका बिलाच्या टोकनवर टिक करा',
    customizeDone: 'बंद करा',
    makeOne: '{n} टोकन → एक बिल',
    pickAll: 'या शेतकऱ्याचे सर्व',
    customTitle: 'कस्टम बिल',
    billFor: 'बिल कोणाच्या नावावर?',
    billForNote: 'या बिलात वेगवेगळ्या शेतकऱ्यांचे टोकन आहेत',
    backList: '← पेंडिंग बिल',
    allDates: 'सर्व तारखा',
    search: 'शेतकऱ्याचे नाव शोधा',
    none: 'पेंडिंग बिल नाही',
    noneFound: 'या तारखेचा / नावाचा शेतकरी सापडला नाही',
    tokens: 'टोकन',
    qtl: 'क्विंटल',
    select: 'या बिलाच्या टोकनवर टिक करा',
    gross: 'एकूण',
    saved: 'सेव्ह केलेली कपात',
    deduction: 'कपात निवडा (फक्त एक)',
    perQtl: '₹/क्विंटल',
    locked: 'बंद',
    utrai: 'उतराई (फोडाई)',
    mapai: 'मापाई (तोलाई)',
    hamali: 'हमाली',
    net: 'देय रक्कम',
    remove: 'पेंडिंगमधून काढा',
    removeAsk: 'टोकन #{n} पेंडिंगमधून काढायचा? (बिल होणार नाही.)',
    grandGross: 'टिक केलेल्या टोकनची एकूण रक्कम',
    grandDed: 'उतराई',
    grandNet: 'देय रक्कम',
    generate: 'बिल बनवा',
    payTitle: 'पेमेंट कसे?',
    payNote: 'हे बिलावर छापले जाईल',
    cash: 'रोख',
    rtgs: 'बँक ट्रान्सफर',
    chequeW: 'चेक',
    upiW: 'UPI / PhonePe / GPay',
    otherW: 'इतर',
    chequeNo: 'चेक नंबर',
    bank: 'बँकेचे नाव',
    otherNote: 'पेमेंट कसे? (उदा. NEFT)',
    makeIt: 'बिल बनवा',
    backModes: '← दुसरी पद्धत',
    cancel: 'रद्द करा',
    wait: 'कृपया थांबा…',
    made: 'बिल तयार झाले',
    billNo: 'बिल नं.',
    print: 'बिल प्रिंट करा',
    popup: 'बिल प्रिंटसाठी या वेबसाइटचे पॉप-अप चालू करा',
    pickOne: 'किमान एक टोकन निवडा',
    needCharge: 'निवडलेल्या प्रत्येक टोकनसाठी उतराई / मापाई / हमाली पैकी एक टाका',
    load: 'उघडले नाही. पुन्हा प्रयत्न करा',
    tokenWord: 'टोकन',
    oldName: 'जुने नाव',
    errors: {
      already_billed: 'या टोकनचे बिल आधीच झाले आहे',
      no_auction: 'लिलाव अजून बाकी आहे',
      no_weight: 'तोलाई अजून बाकी आहे',
      bad_name: 'बिल कोणाच्या नावावर आहे ते निवडा',
      no_mode: 'पेमेंट पद्धत निवडा',
      no_note: 'पेमेंट कसे झाले ते लिहा',
      no_charge: 'निवडलेल्या प्रत्येक टोकनसाठी उतराई / मापाई / हमाली पैकी एक टाका',
      no_utrai: 'उतराई दर ठरलेला नाही: {c} — मंडी ॲडमिनकडून Commodities मध्ये दर टाकून घ्या',
      two_dates: 'एका बिलात एकाच तारखेचे टोकन. दुसऱ्या तारखेच्या टोकनची टिक काढून वेगळे बिल बनवा.',
      bad_advance: 'ॲडव्हांस बिलाच्या रकमेपेक्षा जास्त नको',
      server: 'सर्व्हर त्रुटी. पुन्हा प्रयत्न करा',
    },
  },
}

const num = (v) => Number(v) || 0
const qtl = (v) => num(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })
const farmerKey = (name, phone) =>
  `${String(name || '').trim().toLowerCase().replace(/\s+/g, ' ')}|${String(phone || '').replace(/\s+/g, '')}`

/** the crop's fixed Utrai TODAY (same as the app — not the old saved deduction) */
const lineCharge = (l) => lineUtrai(l)
const lineGross = (l) => num(l.total_weight_quintal) * num(l.rate_per_quintal)
const normName = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ')
/** village of the bill's farmer + first old village, from the PREVIEW print data (Dec 2026) */
const villageOf = (pv, tokenId) => {
  const ls = pv?.lines || []
  const l = ls.find((x) => x.token_id === tokenId && x.village) || ls.find((x) => x.village)
  return { village: l?.village || '', old: pv?.village_edit?.old_village || null }
}

export default function PendingBills({ lang, acc, onBack, onExpired }) {
  const T = TEXT[lang] || TEXT.en
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [reload, setReload] = useState(0)
  const [date, setDate] = useState('')
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(null) // { ids: [pending ids], custom: bool }
  const [customize, setCustomize] = useState(false)
  const [picked, setPicked] = useState(() => new Set()) // pending ids ticked in Customize
  const [oldNames, setOldNames] = useState({}) // token_id → old farmer name (name changed once)

  useEffect(() => {
    let alive = true
    setLoading(true)
    setMsg('')
    fetchPendingFarmers(acc.token)
      .then((d) => {
        if (!alive) return
        setRows(d)
        // grey "Old name" line for farmers whose name was changed
        if (d.length)
          fetchFarmerNameInfo(acc.token, d.map((r) => r.token_id), null)
            .then((x) => alive && setOldNames(x?.tokens || {}))
            .catch(() => {})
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
  }, [acc.token, reload])

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase()
    const map = new Map()
    for (const r of rows) {
      if (q && !String(r.farmer_name || '').toLowerCase().includes(q)) continue
      if (date && String(r.token_date).slice(0, 10) !== date) continue
      const key = farmerKey(r.farmer_name, r.farmer_phone_number)
      if (!map.has(key)) map.set(key, { key, name: r.farmer_name || '-', phone: r.farmer_phone_number || '-', items: [], commodities: new Set(), old: null })
      const g = map.get(key)
      g.old = g.old || oldNames[r.token_id] || null
      g.items.push(r)
      g.commodities.add(r.commodity_name || '-')
    }
    return [...map.values()]
  }, [rows, search, date, oldNames])

  if (open) {
    const items = rows.filter((r) => open.ids.includes(r.pending_id))
    return (
      <FarmerPending
        T={T}
        lang={lang}
        acc={acc}
        items={items}
        custom={open.custom}
        onBack={() => {
          setOpen(null)
          setCustomize(false)
          setPicked(new Set())
          setReload((n) => n + 1)
        }}
        onChanged={() => setReload((n) => n + 1)}
        onExpired={onExpired}
      />
    )
  }

  const togglePick = (ids, on) =>
    setPicked((p) => {
      const n = new Set(p)
      ids.forEach((id) => (on ? n.add(id) : n.delete(id)))
      return n
    })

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

      <div className="pb-filters">
        <div className="pb-date">
          <input type="date" className="bp-input" value={date} onChange={(e) => setDate(e.target.value)} />
          {date ? (
            <button type="button" className="fb-x" onClick={() => setDate('')} title={T.allDates}>
              ✕
            </button>
          ) : (
            <span className="bp-muted bp-small">{T.allDates}</span>
          )}
        </div>
        <input className="bp-input" placeholder={T.search} value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {rows.length > 0 && (
        <div className={'bx-custom' + (customize ? ' on' : '')}>
          <div>
            <b>✂ {T.customize}</b>
            <small>{customize ? T.customizeOn : T.customizeSub}</small>
          </div>
          <button
            type="button"
            className={'bp-btn' + (customize ? ' bp-btn-outline' : '')}
            onClick={() => {
              setCustomize((c) => !c)
              setPicked(new Set())
            }}
          >
            {customize ? T.customizeDone : T.customize}
          </button>
        </div>
      )}

      {msg && <div className="bp-error">{msg}</div>}
      {loading ? (
        <div className="bp-empty">{T.wait}</div>
      ) : groups.length === 0 ? (
        <div className="bp-empty">{rows.length === 0 ? T.none : T.noneFound}</div>
      ) : customize ? (
        <div className="bp-list">
          {groups.map((g) => {
            const ids = g.items.map((l) => l.pending_id)
            const all = ids.every((id) => picked.has(id))
            return (
              <div key={g.key} className="bx-pgroup">
                <label className="bx-pgroup-head">
                  <input type="checkbox" checked={all} onChange={() => togglePick(ids, !all)} />
                  <span>
                    <b>👨‍🌾 {g.name}</b>
                    <small>
                      {g.phone} · {T.pickAll}
                    </small>
                  </span>
                </label>
                {g.items.map((l) => (
                  <label key={l.pending_id} className={'bx-ptok' + (picked.has(l.pending_id) ? ' on' : '')}>
                    <input type="checkbox" checked={picked.has(l.pending_id)} onChange={(e) => togglePick([l.pending_id], e.target.checked)} />
                    <span className="bx-no">#{l.token_number}</span>
                    <span className="bx-who">
                      <b>{l.commodity_name}</b>
                      <small>
                        {prettyDate(l.token_date, lang)} · {qtl(l.total_weight_quintal)} {T.qtl} × {inr(l.rate_per_quintal)}
                      </small>
                    </span>
                    <span className="bx-amt">{inr(lineGross(l) - lineCharge(l).amount)}</span>
                  </label>
                ))}
              </div>
            )
          })}
          {picked.size > 0 && (
            <div className="bx-bottombar">
              <button type="button" className="bp-btn" onClick={() => setOpen({ ids: [...picked], custom: true })}>
                🧾 {T.makeOne.replace('{n}', picked.size)}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="bp-list">
          {groups.map((g) => {
            const net = g.items.reduce((s, l) => s + lineGross(l) - lineCharge(l).amount, 0)
            return (
              <button key={g.key} type="button" className="bp-row pb-farmer" onClick={() => setOpen({ ids: g.items.map((l) => l.pending_id), custom: false })}>
                <span className="pb-ico">👨‍🌾</span>
                <div className="bp-row-main">
                  <div className="bp-row-who">{g.name}</div>
                  {g.old && (
                    <div className="bp-small" style={{ color: '#94a3b8' }}>
                      {T.oldName}: {g.old}
                    </div>
                  )}
                  <div className="bp-muted bp-small">{g.phone}</div>
                  <div className="bp-muted bp-small">
                    {g.items.length} {T.tokens} · {[...g.commodities].join(', ')}
                  </div>
                </div>
                <div className="bp-row-amt">{inr(net)} ›</div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ------------------------------------------------------------------ one farmer
function FarmerPending({ T, lang, acc, items, custom, onBack, onChanged, onExpired }) {
  const [lines, setLines] = useState(() => items.map((r) => ({ ...r, selected: true })))
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const [askMode, setAskMode] = useState(false)
  const [modeStep, setModeStep] = useState('') // '' = pick a mode | CHEQUE | OTHER (need details)
  const [chequeNo, setChequeNo] = useState('')
  const [bank, setBank] = useState('')
  const [otherNote, setOtherNote] = useState('')
  const [modeErr, setModeErr] = useState('')
  const [done, setDone] = useState(null)
  const [billKey, setBillKey] = useState(null) // farmer the bill is in the name of
  const [advanceOn, setAdvanceOn] = useState(false) // mandi's Advance switch
  const [askAdv, setAskAdv] = useState(false)
  const [advance, setAdvance] = useState(0)
  const [confirmMode, setConfirmMode] = useState('') // payment mode waiting for "Confirm"
  const [paper, setPaper] = useState('') // the bill paper (PREVIEW) shown before "Confirm"
  const [nameInfo, setNameInfo] = useState({ old: null, locked: false }) // farmer name changed once?
  const [villageInfo, setVillageInfo] = useState({ village: '', old: null }) // Dec 2026: village + first old one

  useEffect(() => {
    fetchBillSettings(acc.token)
      .then((d) => setAdvanceOn(!!d?.advance_on))
      .catch(() => {})
  }, [acc.token])

  const first = items[0] || {}
  const chosen = lines.filter((l) => l.selected)

  // farmers among the ticked tokens → whose name the bill is in
  const farmers = []
  for (const l of chosen) {
    const k = farmerKey(l.farmer_name, l.farmer_phone_number)
    if (!farmers.some((f) => f.key === k)) farmers.push({ key: k, name: l.farmer_name, phone: l.farmer_phone_number, tokenId: l.token_id })
  }
  const billFor = farmers.find((f) => f.key === billKey) || farmers[0] || null
  const gGross = chosen.reduce((s, l) => s + lineGross(l), 0)
  const gDed = chosen.reduce((s, l) => s + lineCharge(l).amount, 0)

  const fail = (e) => {
    if (e?.message === 'SESSION_EXPIRED') onExpired()
    else setErr(T.errors.server)
  }
  const update = (id, patch) => setLines((ls) => ls.map((l) => (l.pending_id === id ? { ...l, ...patch } : l)))

  async function remove(l) {
    if (!window.confirm(T.removeAsk.replace('{n}', l.token_number))) return
    setBusy('remove')
    setErr('')
    try {
      await removePending(acc.token, l.pending_id)
      const left = lines.filter((x) => x.pending_id !== l.pending_id)
      setLines(left)
      onChanged()
      if (left.length === 0) onBack()
    } catch (ex) {
      fail(ex)
    } finally {
      setBusy('')
    }
  }

  function startBill() {
    setErr('')
    if (chosen.length === 0) return setErr(T.pickOne)
    const miss = missingCrops(chosen)
    if (miss.length) return setErr(T.errors.no_utrai.replace('{c}', miss.join(', ')))
    // one bill = tokens of ONE date only (same as the app)
    if (new Set(chosen.map((l) => String(l.token_date).slice(0, 10))).size > 1) return setErr(T.errors.two_dates)
    setAdvance(0)
    if (advanceOn) return setAskAdv(true)
    setModeStep('')
    setModeErr('')
    setChequeNo('')
    setBank('')
    setOtherNote('')
    setAskMode(true)
  }

  /** same words the app saves: "CHEQUE 123456 (SBI)" · "OTHER: NEFT" */
  function makeWithDetails() {
    if (modeStep === 'CHEQUE') {
      const no = chequeNo.trim()
      const bk = bank.trim()
      return makeBill(`CHEQUE${no ? ' ' + no : ''}${bk ? ` (${bk})` : ''}`.slice(0, 80))
    }
    const note = otherNote.trim()
    if (!note) return setModeErr(T.errors.no_note)
    return makeBill(`OTHER: ${note}`.slice(0, 80))
  }

  /** payment mode chosen → show the bill paper first (PREVIEW, nothing saved yet) — like the app */
  async function makeBill(mode) {
    setAskMode(false)
    setBusy('bill')
    setErr('')
    try {
      const payload = chosen.map((l) => ({ token_id: l.token_id, charge_type: 'utrai', charge_rate: lineCharge(l).rate }))
      const pv = await previewFarmerBill(acc.token, payload, mode, billFor?.tokenId || null, advance)
      if (!pv?.ok) {
        const base = (T.errors[pv?.error] || T.errors.server).replace('{c}', pv?.crop || '-')
        return setErr(pv?.token_number ? `${T.tokenWord} #${pv.token_number}: ${base}` : base)
      }
      setPaper(farmerBillsHtml([pv], 'PREVIEW', false))
      setVillageInfo(villageOf(pv, billFor?.tokenId))
      await loadNameInfo()
      setConfirmMode(mode)
    } catch (ex) {
      fail(ex)
    } finally {
      setBusy('')
    }
  }

  /** 📍 ✏️ in the Confirm screen (Dec 2026) → change the village (any number of times); redraw the paper */
  async function changeVillage(v) {
    try {
      const ids = chosen.map((l) => l.token_id)
      const r = await editFarmerVillage(acc.token, ids, billFor?.tokenId || null, v)
      if (!r?.ok) return r || { ok: false, error: 'server' }
      const payload = chosen.map((l) => ({ token_id: l.token_id, charge_type: 'utrai', charge_rate: lineCharge(l).rate }))
      const pv = await previewFarmerBill(acc.token, payload, confirmMode, billFor?.tokenId || null, advance)
      if (pv?.ok) {
        setPaper(farmerBillsHtml([pv], 'PREVIEW', false))
        setVillageInfo(villageOf(pv, billFor?.tokenId))
      }
      return { ok: true }
    } catch (ex) {
      if (ex?.message === 'SESSION_EXPIRED') onExpired()
      return { ok: false, error: 'server' }
    }
  }

  /** was the farmer name of these tokens already changed? (old name + no ✏️) */
  async function loadNameInfo() {
    try {
      const r = await fetchFarmerNameInfo(acc.token, chosen.map((l) => l.token_id), null)
      const map = r?.tokens || {}
      const mine = chosen
        .filter((l) => farmerKey(l.farmer_name, l.farmer_phone_number) === billFor?.key)
        .map((l) => map[l.token_id])
        .find(Boolean)
      setNameInfo({ old: mine || null, locked: Object.keys(map).length > 0 })
    } catch {
      setNameInfo({ old: null, locked: false })
    }
  }

  /** ✏️ in the Confirm screen → change ONLY the farmer name, once; then redraw the paper */
  async function changeName(newName) {
    try {
      const r = await editFarmerName(acc.token, chosen.map((l) => l.token_id), billFor?.tokenId || null, newName)
      if (!r?.ok) return r || { ok: false, error: 'server' }
      const oldN = normName(billFor?.name)
      const ids = new Set(chosen.map((l) => l.token_id))
      const next = lines.map((l) => (ids.has(l.token_id) && normName(l.farmer_name) === oldN ? { ...l, farmer_name: r.new_name } : l))
      setLines(next)
      setBillKey(farmerKey(r.new_name, billFor?.phone))
      setNameInfo((n) => ({ old: n.old || r.old_name, locked: true }))
      onChanged()
      const payload = next.filter((l) => l.selected).map((l) => ({ token_id: l.token_id, charge_type: 'utrai', charge_rate: lineCharge(l).rate }))
      const pv = await previewFarmerBill(acc.token, payload, confirmMode, billFor?.tokenId || null, advance)
      if (pv?.ok) setPaper(farmerBillsHtml([pv], 'PREVIEW', false))
      return { ok: true }
    } catch (ex) {
      if (ex?.message === 'SESSION_EXPIRED') onExpired()
      return { ok: false, error: 'server' }
    }
  }

  /** "Confirm" pressed → save the bill (the server uses the crop's fixed Utrai) */
  async function saveBill(mode) {
    setBusy('bill')
    setErr('')
    try {
      const payload = chosen.map((l) => ({ token_id: l.token_id, charge_type: 'utrai', charge_rate: lineCharge(l).rate }))
      const r = await makeFarmerBill(acc.token, payload, mode, billFor?.tokenId || null, advance)
      setConfirmMode('')
      if (!r?.ok) {
        const base = (T.errors[r?.error] || T.errors.server).replace('{c}', r?.crop || '-')
        return setErr(r?.token_number ? `${T.tokenWord} #${r.token_number}: ${base}` : base)
      }
      setDone(r)
      setAdvance(0)
      onChanged()
    } catch (ex) {
      setConfirmMode('')
      fail(ex)
    } finally {
      setBusy('')
    }
  }

  if (done) {
    const net = roundRupees((done.lines || []).reduce((s, l) => s + num(l.net_payable_amount), 0) - num(done.bill?.advance_amount))
    return (
      <div className="bp-card fb-done">
        <div className="fb-done-tick">✓</div>
        <h1 className="bp-name">{T.made}</h1>
        <p className="bp-muted">
          {T.billNo} <b>{done.bill?.bill_code || done.bill?.bill_no}</b> · {done.bill?.farmer_name} · {done.bill?.payment_mode}
        </p>
        <div className="fb-done-amt">{inr(net)}</div>
        <div className="fb-actions">
          <button type="button" className="bp-btn" onClick={() => printFarmerBill(done) || alert(T.popup)}>
            🖨 {T.print}
          </button>
          <button type="button" className="bp-btn bp-btn-outline" onClick={onBack}>
            {T.backList}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="bp-card fb">
      <div className="bp-top">
        <div>
          <div className="bp-muted">{T.title}</div>
          <h1 className="bp-name">{custom ? T.customTitle : lines[0]?.farmer_name || first.farmer_name}</h1>
          {!custom && nameInfo.old && (
            <div className="bp-small" style={{ color: '#94a3b8' }}>
              {T.oldName}: {nameInfo.old}
            </div>
          )}
          {!custom && <div className="bp-muted bp-small">{first.farmer_phone_number}</div>}
        </div>
        <button type="button" className="bp-btn bp-btn-outline" onClick={onBack}>
          {T.backList}
        </button>
      </div>

      <div className="bp-muted bp-small pb-hint">{T.select}</div>
      {err && <div className="bp-error">{err}</div>}

      {farmers.length > 1 && (
        <div className="bx-namebox">
          <div className="bx-namebox-title">👨‍🌾 {T.billFor}</div>
          <div className="bx-namebox-note">{T.billForNote}</div>
          {farmers.map((f) => (
            <label key={f.key} className={'bx-name' + (billFor?.key === f.key ? ' on' : '')}>
              <input type="radio" name="pbillfor" checked={billFor?.key === f.key} onChange={() => setBillKey(f.key)} />
              <span>
                <b>{f.name}</b>
                <small>{f.phone || '-'}</small>
              </span>
            </label>
          ))}
        </div>
      )}

      <div className="fb-lines">
        {lines.map((l) => {
          const c = lineCharge(l)
          const gross = lineGross(l)
          return (
            <div key={l.pending_id} className={'fb-line' + (l.selected ? '' : ' pb-off')}>
              <div className="fb-line-top">
                <label className="pb-check">
                  <input type="checkbox" checked={l.selected} onChange={(e) => update(l.pending_id, { selected: e.target.checked })} />
                  <div>
                    <b>
                      #{l.token_number} — {l.commodity_name}
                    </b>
                    <div className="bp-muted bp-small">
                      {custom ? `${l.farmer_name} · ` : ''}
                      {prettyDate(l.token_date, lang)} · {l.buyer_name} · {qtl(l.total_weight_quintal)} {T.qtl} × {inr(l.rate_per_quintal)}
                    </div>
                  </div>
                </label>
                <button type="button" className="fb-x" title={T.remove} disabled={!!busy} onClick={() => remove(l)}>
                  🗑
                </button>
              </div>
              <div className="fb-gross">
                {T.gross}: <b>{inr(gross)}</b>
              </div>

              <UtraiLine lang={lang} line={l} />
              <div className="fb-net">
                {T.net}: <b>{inr(gross - c.amount)}</b>
              </div>
            </div>
          )
        })}
      </div>

      <div className="fb-total">
        <div>
          <span>
            {T.grandGross} ({chosen.length})
          </span>
          <b>{inr(gGross)}</b>
        </div>
        <div>
          <span>{T.grandDed}</span>
          <b>{inr(gDed)}</b>
        </div>
        <div className="big">
          <span>{T.grandNet}</span>
          <b>{inr(gGross - gDed)}</b>
        </div>
      </div>
      <div className="fb-actions pb-one">
        <button type="button" className="bp-btn" disabled={!!busy || chosen.length === 0} onClick={startBill}>
          🧾 {busy === 'bill' ? T.wait : T.generate}
        </button>
      </div>

      {askMode && (
        <div className="fb-modal" role="dialog" aria-modal="true" onClick={() => setAskMode(false)}>
          <div className="fb-modal-box" onClick={(e) => e.stopPropagation()}>
            <h2>{T.payTitle}</h2>
            <p>
              {T.grandNet}: <b>{inr(roundRupees(gGross - gDed - advance))}</b>
            </p>
            {billFor && (
              <p className="bp-muted">
                {T.billFor}: <b>{billFor.name}</b>
              </p>
            )}
            {modeStep === '' ? (
              <div className="fb-modes" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))' }}>
                <button type="button" className="cash" onClick={() => makeBill('CASH')}>
                  <span>💵</span>
                  <b>CASH</b>
                  <small>{T.cash}</small>
                </button>
                <button type="button" className="rtgs" onClick={() => makeBill('RTGS')}>
                  <span>🏦</span>
                  <b>RTGS</b>
                  <small>{T.rtgs}</small>
                </button>
                <button type="button" className="rtgs" onClick={() => setModeStep('CHEQUE')}>
                  <span>🧾</span>
                  <b>CHEQUE</b>
                  <small>{T.chequeW}</small>
                </button>
                <button type="button" className="rtgs" onClick={() => makeBill('UPI')}>
                  <span>📱</span>
                  <b>UPI</b>
                  <small>{T.upiW}</small>
                </button>
                <button type="button" className="cash" onClick={() => setModeStep('OTHER')}>
                  <span>✏️</span>
                  <b>OTHER</b>
                  <small>{T.otherW}</small>
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 10, margin: '12px 0', textAlign: 'left' }}>
                <b>{modeStep === 'CHEQUE' ? `🧾 CHEQUE — ${T.chequeW}` : `✏️ OTHER — ${T.otherW}`}</b>
                {modeStep === 'CHEQUE' ? (
                  <>
                    <input
                      className="bp-input"
                      value={chequeNo}
                      onChange={(e) => setChequeNo(e.target.value.replace(/[^\dA-Za-z]/g, '').slice(0, 20))}
                      placeholder={T.chequeNo}
                      inputMode="numeric"
                      autoFocus
                    />
                    <input className="bp-input" value={bank} onChange={(e) => setBank(e.target.value.slice(0, 30))} placeholder={T.bank} />
                  </>
                ) : (
                  <input
                    className="bp-input"
                    value={otherNote}
                    onChange={(e) => {
                      setOtherNote(e.target.value.slice(0, 40))
                      setModeErr('')
                    }}
                    placeholder={T.otherNote}
                    autoFocus
                  />
                )}
                {modeErr && <div className="bp-error">{modeErr}</div>}
                <button type="button" className="bp-btn" onClick={makeWithDetails}>
                  🧾 {T.makeIt}
                </button>
                <button type="button" className="fb-link" onClick={() => setModeStep('')}>
                  {T.backModes}
                </button>
              </div>
            )}
            <p className="fb-note">{T.payNote}</p>
            <button type="button" className="bp-btn bp-btn-outline" onClick={() => setAskMode(false)}>
              {T.cancel}
            </button>
          </div>
        </div>
      )}

      {askAdv && (
        <AdvanceModal
          lang={lang}
          amount={Math.round((gGross - gDed) * 100) / 100}
          onCancel={() => setAskAdv(false)}
          onDone={(a) => {
            setAdvance(a)
            setAskAdv(false)
            setAskMode(true)
          }}
        />
      )}

      {confirmMode && (
        <ConfirmModal
          lang={lang}
          farmer={billFor?.name}
          date={chosen[0] ? prettyDate(String(chosen[0].token_date).slice(0, 10), lang) : ''}
          tokens={chosen.length}
          gross={gGross}
          utrai={gDed}
          advance={advance}
          mode={confirmMode}
          busy={busy === 'bill'}
          paper={paper}
          oldName={nameInfo.old}
          nameLocked={nameInfo.locked}
          onEditName={changeName}
          village={villageInfo.village}
          oldVillage={villageInfo.old}
          onEditVillage={changeVillage}
          onBack={() => setConfirmMode('')}
          onConfirm={() => saveBill(confirmMode)}
        />
      )}
    </div>
  )
}