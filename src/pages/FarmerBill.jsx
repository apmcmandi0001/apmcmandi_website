import { useEffect, useMemo, useRef, useState } from 'react'
import { inr, prettyDate } from '../data'
import {
  fetchBillToken, fetchReadyTokens, addToPending, makeFarmerBill, fetchBillSettings, previewFarmerBill,
  editFarmerName, fetchFarmerNameInfo, editFarmerVillage,
} from '../trader/brokerHomeApi'
import { UtraiLine, AdvanceModal, ConfirmModal, lineUtrai, missingCrops, roundRupees } from './BillSteps'
import { printFarmerBill, farmerBillsHtml } from '../trader/farmerBillPrint'
import './FarmerBill.css'
import './BrokerExtra.css'

// =============================================================================
// Farmer bill (website) — same as the app's "Bill for Farmer":
//   pick date → list of that date's tokens ready for a bill (search, tick)
//   → Utrai is cut automatically at the crop's FIXED rate (Commodities) — nothing to type
//   → tokens of different farmers may go in one bill: pick whose name it is in
//   → one bill = tokens of ONE date only
//   → Add to Pending  or  Generate Bill: Advance (if the mandi's switch is ON) →
//     payment mode → check & Confirm (nothing saved before) → print
//   → in the Confirm screen the farmer NAME can be changed ONCE (then only admin)
// =============================================================================

const TEXT = {
  en: {
    title: 'Farmer bill',
    back: '← Dashboard',
    date: 'Token date',
    search: 'Search token no. or farmer name',
    addNo: 'Add',
    ready: 'Ready for bill on this date',
    readyNone: 'No weighed tokens waiting for a bill on this date',
    readyNoneFound: 'No token found — type the token number and press Add',
    otherFarmer: 'different farmer — can still be added',
    selected: 'In this bill',
    none: 'Tick tokens above to add them to the bill',
    billFor: 'Bill in the name of',
    billForNote: 'This bill has tokens of different farmers',
    farmer: 'Farmer',
    qtl: 'qtl',
    gross: 'Gross',
    deduction: 'Deduction (only one)',
    perQtl: '₹/qtl',
    locked: 'locked',
    utrai: 'Utrai (Fodai)',
    mapai: 'Mapai (Tolai)',
    hamali: 'Hamali',
    net: 'Net payable',
    remove: 'Remove',
    grandGross: 'Grand gross',
    grandDed: 'Utrai',
    grandNet: 'Grand net payable',
    toPending: 'Add to Pending',
    generate: 'Generate Bill',
    pendingNote: 'Utrai is taken automatically at the mandi\'s fixed rate',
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
    added: '✓ {n} tokens added to Pending Bills',
    made: 'Bill made',
    billNo: 'Bill No.',
    print: 'Print bill',
    another: 'Make another bill',
    popup: 'Allow pop-ups for this website to print the bill',
    load: 'Could not load. Please try again',
    errors: {
      bad: 'Enter a valid token number',
      not_found: 'Token not found on this date',
      other_broker: 'This token belongs to another broker',
      already_added: 'Already added',
      already_billed: 'Bill already made for this token',
      in_pending: 'Already in Pending — make its bill from Pending Bills',
      no_auction: 'Auction pending for this token',
      no_weight: 'Weighing pending for this token',
      no_charge: 'Enter Utrai, Mapai or Hamali for every token',
      no_utrai: 'Utrai rate not set for {c} — ask the Mandi Admin to set it in Commodities',
      two_dates: 'One bill = tokens of ONE date only. Remove the other date\'s tokens and make a separate bill.',
      bad_advance: 'Advance cannot be more than the bill amount',
      duplicate: 'A token was added twice',
      no_mode: 'Choose how the farmer is paid',
      no_note: 'Write how it is paid',
      bad_name: 'Choose whose name the bill is in',
      server: 'Server error. Please try again',
    },
    tokenWord: 'Token',
  },
  hi: {
    title: 'किसान का बिल',
    back: '← डैशबोर्ड',
    date: 'टोकन की तारीख',
    search: 'टोकन नंबर या किसान का नाम खोजें',
    addNo: 'जोड़ें',
    ready: 'इस दिन बिल के लिए तैयार',
    readyNone: 'इस दिन बिल के लिए कोई तौला हुआ टोकन नहीं',
    readyNoneFound: 'टोकन नहीं मिला — टोकन नंबर लिखकर जोड़ें दबाएं',
    otherFarmer: 'दूसरा किसान — फिर भी जोड़ सकते हैं',
    selected: 'इस बिल में',
    none: 'ऊपर टोकन पर टिक करके बिल में जोड़ें',
    billFor: 'बिल किसके नाम पर?',
    billForNote: 'इस बिल में अलग-अलग किसानों के टोकन हैं',
    farmer: 'किसान',
    qtl: 'क्विंटल',
    gross: 'कुल',
    deduction: 'कटौती चुनें (केवल एक)',
    perQtl: '₹/क्विंटल',
    locked: 'बंद',
    utrai: 'उतराई (फोडाई)',
    mapai: 'मापाई (तोलाई)',
    hamali: 'हमाली',
    net: 'देय रकम',
    remove: 'हटाएं',
    grandGross: 'कुल रकम',
    grandDed: 'उतराई',
    grandNet: 'कुल देय रकम',
    toPending: 'पेंडिंग में डालें',
    generate: 'बिल बनाएं',
    pendingNote: 'उतराई मंडी की तय दर से अपने आप कटेगी',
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
    added: '✓ {n} टोकन पेंडिंग में जोड़े',
    made: 'बिल बन गया',
    billNo: 'बिल नं.',
    print: 'बिल प्रिंट करें',
    another: 'दूसरा बिल बनाएं',
    popup: 'बिल प्रिंट के लिए इस वेबसाइट के पॉप-अप चालू करें',
    load: 'नहीं खुला। फिर से कोशिश करें',
    errors: {
      bad: 'सही टोकन नंबर डालें',
      not_found: 'इस तारीख में टोकन नहीं मिला',
      other_broker: 'यह टोकन आपका नहीं है',
      already_added: 'यह टोकन पहले से जोड़ा गया है',
      already_billed: 'इस टोकन का बिल बन चुका है',
      in_pending: 'यह टोकन पहले से पेंडिंग में है, बिल पेंडिंग बिल से बनाएं',
      no_auction: 'लिलाव अभी बाकी है',
      no_weight: 'तोलाई अभी बाकी है',
      no_charge: 'हर टोकन के लिए उतराई / मापाई / हमाली में से एक डालें',
      no_utrai: 'उतराई दर तय नहीं: {c} — मंडी एडमिन से Commodities में दर डलवाएं',
      two_dates: 'एक बिल में एक ही तारीख के टोकन। दूसरी तारीख के टोकन हटाकर अलग बिल बनाएं।',
      bad_advance: 'ॲडव्हांस बिल की रकम से ज़्यादा नहीं',
      duplicate: 'एक टोकन दो बार जोड़ा गया',
      no_mode: 'भुगतान का तरीका चुनें',
      no_note: 'भुगतान कैसे हुआ, लिखें',
      bad_name: 'बिल किसके नाम पर है, चुनें',
      server: 'सर्वर त्रुटि। फिर से कोशिश करें',
    },
    tokenWord: 'टोकन',
  },
  mr: {
    title: 'शेतकरी बिल',
    back: '← डॅशबोर्ड',
    date: 'टोकनची तारीख',
    search: 'टोकन नंबर किंवा शेतकऱ्याचे नाव शोधा',
    addNo: 'जोडा',
    ready: 'या दिवशी बिलासाठी तयार',
    readyNone: 'या दिवशी बिलासाठी तोललेला टोकन नाही',
    readyNoneFound: 'टोकन सापडला नाही — टोकन नंबर लिहून जोडा दाबा',
    otherFarmer: 'दुसरा शेतकरी — तरीही जोडू शकता',
    selected: 'या बिलात',
    none: 'वरील टोकनवर टिक करून बिलात जोडा',
    billFor: 'बिल कोणाच्या नावावर?',
    billForNote: 'या बिलात वेगवेगळ्या शेतकऱ्यांचे टोकन आहेत',
    farmer: 'शेतकरी',
    qtl: 'क्विंटल',
    gross: 'एकूण',
    deduction: 'कपात निवडा (फक्त एक)',
    perQtl: '₹/क्विंटल',
    locked: 'बंद',
    utrai: 'उतराई (फोडाई)',
    mapai: 'मापाई (तोलाई)',
    hamali: 'हमाली',
    net: 'देय रक्कम',
    remove: 'काढा',
    grandGross: 'एकूण रक्कम',
    grandDed: 'उतराई',
    grandNet: 'एकूण देय रक्कम',
    toPending: 'पेंडिंगमध्ये टाका',
    generate: 'बिल बनवा',
    pendingNote: 'उतराई मंडीच्या ठरलेल्या दराने आपोआप कापली जाईल',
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
    added: '✓ {n} टोकन पेंडिंगमध्ये जोडले',
    made: 'बिल तयार झाले',
    billNo: 'बिल नं.',
    print: 'बिल प्रिंट करा',
    another: 'दुसरे बिल बनवा',
    popup: 'बिल प्रिंटसाठी या वेबसाइटचे पॉप-अप चालू करा',
    load: 'उघडले नाही. पुन्हा प्रयत्न करा',
    errors: {
      bad: 'योग्य टोकन नंबर टाका',
      not_found: 'या तारखेला टोकन सापडला नाही',
      other_broker: 'हा टोकन तुमचा नाही',
      already_added: 'हा टोकन आधीच जोडला आहे',
      already_billed: 'या टोकनचे बिल आधीच झाले आहे',
      in_pending: 'हा टोकन आधीच पेंडिंगमध्ये आहे, बिल पेंडिंग बिलमधून बनवा',
      no_auction: 'लिलाव अजून बाकी आहे',
      no_weight: 'तोलाई अजून बाकी आहे',
      no_charge: 'प्रत्येक टोकनसाठी उतराई / मापाई / हमाली पैकी एक टाका',
      no_utrai: 'उतराई दर ठरलेला नाही: {c} — मंडी ॲडमिनकडून Commodities मध्ये दर टाकून घ्या',
      two_dates: 'एका बिलात एकाच तारखेचे टोकन. दुसऱ्या तारखेचे टोकन काढून वेगळे बिल बनवा.',
      bad_advance: 'ॲडव्हांस बिलाच्या रकमेपेक्षा जास्त नको',
      duplicate: 'एक टोकन दोनदा जोडला',
      no_mode: 'पेमेंट पद्धत निवडा',
      no_note: 'पेमेंट कसे झाले ते लिहा',
      bad_name: 'बिल कोणाच्या नावावर आहे ते निवडा',
      server: 'सर्व्हर त्रुटी. पुन्हा प्रयत्न करा',
    },
    tokenWord: 'टोकन',
  },
}

const num = (v) => Number(v) || 0
const qtl = (v) => num(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })
const ymd = (d) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return z.toISOString().slice(0, 10)
}
const farmerKey = (name, phone) =>
  `${String(name || '').trim().toLowerCase().replace(/\s+/g, ' ')}|${String(phone || '').replace(/\s+/g, '')}`
const lineKey = (l) => farmerKey(l.farmer_name, l.farmer_phone_number)
const normName = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ')
/** village of the bill's farmer + first old village, from the PREVIEW print data (Dec 2026) */
const villageOf = (pv, tokenId) => {
  const ls = pv?.lines || []
  const l = ls.find((x) => x.token_id === tokenId && x.village) || ls.find((x) => x.village)
  return { village: l?.village || '', old: pv?.village_edit?.old_village || null }
}

/** one line = token from the server; its deduction is the crop's fixed Utrai */
const lineCharge = (l) => lineUtrai(l)
const lineGross = (l) => num(l.total_weight_quintal) * num(l.rate_per_quintal)
const newLine = (r) => ({ ...r })

export default function FarmerBill({ lang, acc, onBack, onExpired, initialDate, preselectTokenId }) {
  const T = TEXT[lang] || TEXT.en
  const [date, setDate] = useState(() => initialDate || ymd(new Date()))
  const [ready, setReady] = useState([])
  const [readyLoading, setReadyLoading] = useState(true)
  const [readyReload, setReadyReload] = useState(0)
  const [search, setSearch] = useState('')
  const [lines, setLines] = useState([])
  const [billKey, setBillKey] = useState(null) // farmer the bill is in the name of
  const [busy, setBusy] = useState('') // add | pending | bill
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')
  const [askMode, setAskMode] = useState(false)
  const [modeStep, setModeStep] = useState('') // '' = pick a mode | CHEQUE | OTHER (need details)
  const [chequeNo, setChequeNo] = useState('')
  const [bank, setBank] = useState('')
  const [otherNote, setOtherNote] = useState('')
  const [modeErr, setModeErr] = useState('')
  const [done, setDone] = useState(null) // print data of the bill just made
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
  const preselected = useRef(false)

  const errText = (r) => {
    const base = (T.errors[r?.error] || T.errors.server).replace('{c}', r?.crop || '-')
    return r?.token_number ? `${T.tokenWord} #${r.token_number}: ${base}` : base
  }
  const fail = (e) => {
    if (e?.message === 'SESSION_EXPIRED') onExpired()
    else setErr(T.errors.server)
  }

  // ready tokens of the selected date
  useEffect(() => {
    let alive = true
    setReadyLoading(true)
    fetchReadyTokens(acc.token, date)
      .then((d) => {
        if (!alive) return
        setReady(d)
        // opened from Token progress → tick that token
        if (preselectTokenId && !preselected.current) {
          preselected.current = true
          const t = d.find((x) => x.token_id === preselectTokenId)
          if (t) setLines((ls) => (ls.some((l) => l.token_id === t.token_id) ? ls : [...ls, newLine(t)]))
        }
      })
      .catch((e) => alive && fail(e))
      .finally(() => alive && setReadyLoading(false))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acc.token, date, readyReload])

  // farmers in this bill
  const farmers = useMemo(() => {
    const map = new Map()
    for (const l of lines) {
      const k = lineKey(l)
      if (!map.has(k)) map.set(k, { key: k, name: l.farmer_name, phone: l.farmer_phone_number, tokenId: l.token_id })
    }
    return [...map.values()]
  }, [lines])
  const chosen = farmers.find((f) => f.key === billKey) || farmers[0] || null

  const picked = new Set(lines.map((l) => l.token_id))
  const q = search.trim().toLowerCase()
  const readyShown = ready.filter(
    (t) => !q || String(t.token_number).startsWith(q) || String(t.farmer_name || '').toLowerCase().includes(q),
  )

  function toggle(t) {
    setErr('')
    setOk('')
    if (picked.has(t.token_id)) setLines((ls) => ls.filter((l) => l.token_id !== t.token_id))
    else setLines((ls) => [...ls, newLine(t)])
  }

  /** Token number typed that is not in the list (e.g. checks why it is not ready) */
  async function addByNumber(e) {
    e.preventDefault()
    setErr('')
    setOk('')
    const n = parseInt(search, 10)
    if (!n || n < 1 || String(n) !== search.trim()) return setErr(T.errors.bad)
    const inList = ready.find((t) => t.token_number === n)
    if (inList) {
      if (!picked.has(inList.token_id)) toggle(inList)
      setSearch('')
      return
    }
    setBusy('add')
    try {
      const r = await fetchBillToken(acc.token, n, date)
      if (!r?.ok) return setErr(errText(r))
      if (picked.has(r.token_id)) return setErr(T.errors.already_added)
      setLines((ls) => [...ls, newLine(r)])
      setSearch('')
    } catch (ex) {
      fail(ex)
    } finally {
      setBusy('')
    }
  }

  // the server always uses the crop's fixed Utrai; this is only sent for clarity
  const items = () => lines.map((l) => ({ token_id: l.token_id, charge_type: 'utrai', charge_rate: lineCharge(l).rate }))
  /** every crop has a Utrai rate? (else shows which ones are missing) */
  const allCharged = () => {
    const miss = missingCrops(lines)
    if (miss.length) setErr(T.errors.no_utrai.replace('{c}', miss.join(', ')))
    return miss.length === 0
  }

  async function toPending() {
    setErr('')
    setOk('')
    if (!allCharged()) return
    setBusy('pending')
    try {
      const r = await addToPending(acc.token, items())
      if (!r?.ok) return setErr(errText(r))
      setOk(T.added.replace('{n}', r.count))
      setLines([])
      setBillKey(null)
      setReadyReload((n) => n + 1)
    } catch (ex) {
      fail(ex)
    } finally {
      setBusy('')
    }
  }

  function startBill() {
    setErr('')
    setOk('')
    if (!allCharged()) return
    // one bill = tokens of ONE date only (same as the app)
    if (new Set(lines.map((l) => String(l.token_date).slice(0, 10))).size > 1) return setErr(T.errors.two_dates)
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
    try {
      const pv = await previewFarmerBill(acc.token, items(), mode, chosen?.tokenId || null, advance)
      if (!pv?.ok) return setErr(errText(pv))
      setPaper(farmerBillsHtml([pv], 'PREVIEW', false))
      setVillageInfo(villageOf(pv, chosen?.tokenId))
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
      const ids = lines.map((l) => l.token_id)
      const r = await editFarmerVillage(acc.token, ids, chosen?.tokenId || null, v)
      if (!r?.ok) return r || { ok: false, error: 'server' }
      const payload = items()
      const pv = await previewFarmerBill(acc.token, payload, confirmMode, chosen?.tokenId || null, advance)
      if (pv?.ok) {
        setPaper(farmerBillsHtml([pv], 'PREVIEW', false))
        setVillageInfo(villageOf(pv, chosen?.tokenId))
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
      const r = await fetchFarmerNameInfo(acc.token, lines.map((l) => l.token_id), null)
      const map = r?.tokens || {}
      const mine = lines.filter((l) => lineKey(l) === chosen?.key).map((l) => map[l.token_id]).find(Boolean)
      setNameInfo({ old: mine || null, locked: Object.keys(map).length > 0 })
    } catch {
      setNameInfo({ old: null, locked: false })
    }
  }

  /** ✏️ in the Confirm screen → change ONLY the farmer name, once; then redraw the paper */
  async function changeName(newName) {
    try {
      const r = await editFarmerName(acc.token, lines.map((l) => l.token_id), chosen?.tokenId || null, newName)
      if (!r?.ok) return r || { ok: false, error: 'server' }
      const oldN = normName(chosen?.name)
      const phone = chosen?.phone
      const next = lines.map((l) => (normName(l.farmer_name) === oldN ? { ...l, farmer_name: r.new_name } : l))
      setLines(next)
      setBillKey(farmerKey(r.new_name, phone))
      setNameInfo((n) => ({ old: n.old || r.old_name, locked: true }))
      setReadyReload((n) => n + 1)
      const its = next.map((l) => ({ token_id: l.token_id, charge_type: 'utrai', charge_rate: lineCharge(l).rate }))
      const pv = await previewFarmerBill(acc.token, its, confirmMode, chosen?.tokenId || null, advance)
      if (pv?.ok) setPaper(farmerBillsHtml([pv], 'PREVIEW', false))
      return { ok: true }
    } catch (ex) {
      if (ex?.message === 'SESSION_EXPIRED') onExpired()
      return { ok: false, error: 'server' }
    }
  }

  /** "Confirm" pressed → save the bill */
  async function saveBill(mode) {
    setBusy('bill')
    try {
      const r = await makeFarmerBill(acc.token, items(), mode, chosen?.tokenId || null, advance)
      setConfirmMode('')
      if (!r?.ok) return setErr(errText(r))
      setDone(r)
      setAdvance(0)
      setLines([])
      setBillKey(null)
      setReadyReload((n) => n + 1)
    } catch (ex) {
      setConfirmMode('')
      fail(ex)
    } finally {
      setBusy('')
    }
  }

  const gGross = lines.reduce((s, l) => s + lineGross(l), 0)
  const gDed = lines.reduce((s, l) => s + lineCharge(l).amount, 0)
  const gNet = gGross - gDed
  const netAfter = roundRupees(gNet - advance)

  // ---------------------------------------------------------------- bill made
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
          <button type="button" className="bp-btn bp-btn-outline" onClick={() => setDone(null)}>
            {T.another}
          </button>
        </div>
        <button type="button" className="fb-link" onClick={onBack}>
          {T.back}
        </button>
      </div>
    )
  }

  // ---------------------------------------------------------------- form
  return (
    <div className="bp-card fb">
      <div className="bp-top">
        <div>
          <div className="bp-muted">{acc.name}</div>
          <h1 className="bp-name">{T.title}</h1>
        </div>
        <button type="button" className="bp-btn bp-btn-outline" onClick={onBack}>
          {T.back}
        </button>
      </div>

      {/* date + search */}
      <form className="fb-add" onSubmit={addByNumber}>
        <label>
          <span>{T.date}</span>
          <input type="date" className="bp-input" value={date} max={ymd(new Date())} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </label>
        <label className="fb-add-no">
          <span>{T.search}</span>
          <div>
            <input className="bp-input" value={search} onChange={(e) => setSearch(e.target.value.slice(0, 40))} placeholder="#" />
            <button type="submit" className="bp-btn" disabled={busy === 'add'}>
              {busy === 'add' ? '…' : `+ ${T.addNo}`}
            </button>
          </div>
        </label>
      </form>

      {/* ready list */}
      <div className="bx-section">
        {T.ready} <b>{ready.length}</b>
      </div>
      {readyLoading ? (
        <div className="bp-empty">{T.wait}</div>
      ) : ready.length === 0 ? (
        <div className="bx-empty-sm">{T.readyNone}</div>
      ) : readyShown.length === 0 ? (
        <div className="bx-empty-sm">{T.readyNoneFound}</div>
      ) : (
        <div className="bx-ready">
          {readyShown.map((t) => {
            const on = picked.has(t.token_id)
            const other = !on && chosen && lineKey(t) !== chosen.key
            return (
              <label key={t.token_id} className={'bx-ready-row' + (on ? ' on' : '') + (other ? ' other' : '')}>
                <input type="checkbox" checked={on} onChange={() => toggle(t)} />
                <span className="bx-no">#{t.token_number}</span>
                <span className="bx-who">
                  <b>{t.farmer_name}</b>
                  <small>
                    {t.farmer_phone_number || '-'} · {t.commodity_name} · {qtl(t.total_weight_quintal)} {T.qtl} × {inr(t.rate_per_quintal)}
                  </small>
                  {other && <em>⚠ {T.otherFarmer}</em>}
                </span>
                <span className="bx-amt">{inr(lineGross(t))}</span>
              </label>
            )
          })}
        </div>
      )}

      {err && <div className="bp-error">{err}</div>}
      {ok && <div className="fb-ok">{ok}</div>}

      {/* bill in the name of */}
      {farmers.length > 1 && (
        <div className="bx-namebox">
          <div className="bx-namebox-title">👨‍🌾 {T.billFor}</div>
          <div className="bx-namebox-note">{T.billForNote}</div>
          {farmers.map((f) => (
            <label key={f.key} className={'bx-name' + (chosen?.key === f.key ? ' on' : '')}>
              <input type="radio" name="billfor" checked={chosen?.key === f.key} onChange={() => setBillKey(f.key)} />
              <span>
                <b>{f.name}</b>
                <small>{f.phone || '-'}</small>
              </span>
            </label>
          ))}
        </div>
      )}
      {farmers.length === 1 && (
        <div className="fb-farmer set">
          <span>👨‍🌾</span>
          <b>
            {T.farmer}: {chosen.name} · {chosen.phone || '-'}
          </b>
        </div>
      )}

      <div className="bx-section">
        {T.selected} <b>{lines.length}</b>
      </div>
      {lines.length === 0 ? (
        <div className="bx-empty-sm">{T.none}</div>
      ) : (
        <div className="fb-lines">
          {lines.map((l) => {
            const c = lineCharge(l)
            const gross = lineGross(l)
            return (
              <div key={l.token_id} className="fb-line">
                <div className="fb-line-top">
                  <div>
                    <b>
                      #{l.token_number} — {l.commodity_name}
                    </b>
                    <div className="bp-muted bp-small">
                      {l.farmer_name} · {prettyDate(l.token_date, lang)} · {l.buyer_name} · {qtl(l.total_weight_quintal)} {T.qtl} × {inr(l.rate_per_quintal)}
                    </div>
                  </div>
                  <button type="button" className="fb-x" title={T.remove} onClick={() => setLines((ls) => ls.filter((x) => x.token_id !== l.token_id))}>
                    ✕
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
      )}

      {lines.length > 0 && (
        <>
          <div className="fb-total">
            <div>
              <span>{T.grandGross}</span>
              <b>{inr(gGross)}</b>
            </div>
            <div>
              <span>{T.grandDed}</span>
              <b>{inr(gDed)}</b>
            </div>
            <div className="big">
              <span>{T.grandNet}</span>
              <b>{inr(gNet)}</b>
            </div>
          </div>
          <div className="fb-actions">
            <button type="button" className="bp-btn bp-btn-outline" disabled={!!busy} onClick={toPending}>
              ⏳ {busy === 'pending' ? T.wait : T.toPending}
            </button>
            <button type="button" className="bp-btn" disabled={!!busy} onClick={startBill}>
              🧾 {busy === 'bill' ? T.wait : T.generate}
            </button>
          </div>
          <p className="fb-note">{T.pendingNote}</p>
        </>
      )}

      {askMode && (
        <div className="fb-modal" role="dialog" aria-modal="true" onClick={() => setAskMode(false)}>
          <div className="fb-modal-box" onClick={(e) => e.stopPropagation()}>
            <h2>{T.payTitle}</h2>
            <p>
              {T.grandNet}: <b>{inr(netAfter)}</b>
            </p>
            {chosen && (
              <p className="bp-muted">
                {T.billFor}: <b>{chosen.name}</b>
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
          amount={Math.round(gNet * 100) / 100}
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
          farmer={chosen?.name}
          date={lines[0] ? prettyDate(String(lines[0].token_date).slice(0, 10), lang) : ''}
          tokens={lines.length}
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