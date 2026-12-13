import { useState } from 'react'
import { inr } from '../data'

// =============================================================================
// Farmer bill steps shared by "Farmer bill" and "Pending bills" (website) —
// same as the app (Nov 2026):
//   • FIXED UTRAI: deduction = weight × the crop's fixed Utrai rate (set by the
//     Mandi Admin in Commodities). Nothing to type. No rate → cannot bill.
//   • Advance (only when the mandi's Advance switch is ON) → Net = round(Amount − Advance)
//   • Confirm screen before saving: the bill PAPER exactly as it will print (marked
//     PREVIEW) + the totals — nothing is saved until "Confirm"
//   • Farmer name edit (Nov 2026): ✏️ next to the farmer — ONLY the name, ONCE
//     (the server checks it). After that only admin can change it. The old
//     name shows as a small grey line (it is not printed on the bill).
//   • Village edit (Dec 2026): 📍 village with its own ✏️ — ANY number of times
//     before the bill; the first old village shows as a small grey line.
// =============================================================================

const TEXT = {
  en: {
    utrai: 'Utrai',
    fixed: 'Mandi fixed rate',
    missing: (c) => `Utrai rate not set for ${c} — ask the Mandi Admin to set it in Commodities`,
    advTitle: 'Advance',
    amount: 'Amount',
    advLabel: 'Advance amount (₹)',
    advEmpty: 'Leave empty if there is no advance',
    advBad: 'Enter a valid amount',
    advBig: 'Advance cannot be more than the bill amount',
    net: 'Net payable',
    cancel: 'Cancel',
    next: 'Continue',
    confTitle: 'Check the bill',
    confNote: 'Nothing is saved until you press Confirm',
    farmer: 'Farmer',
    date: 'Date',
    tokens: 'Tokens',
    gross: 'Gross',
    advance: 'Advance',
    roundOff: 'Round off',
    mode: 'Payment',
    back: '← Back',
    confirm: '✓ Confirm & make bill',
    editName: 'Change name',
    nameOnce: 'You can change the farmer name only ONCE. After this only admin can change it.',
    newName: 'New name',
    save: 'Save',
    oldName: 'Old name',
    nameLocked: 'Name changed — only admin can change it now',
    nameErr: {
      edit_used: 'Name already changed once — only admin can change it now',
      bad_name: 'Name must be 2 to 80 letters',
      same_name: 'New name is the same as the old one',
      already_billed: 'Bill already made for these tokens',
      server: 'Could not change the name. Please try again',
    },
    village: 'Village',
    editVillage: 'Change village',
    newVillage: 'New village',
    oldVillage: 'Old village',
    villageErr: {
      bad_village: 'Village must be 2 to 80 letters',
      same_village: 'New village is the same as the old one',
      already_billed: 'Bill already made for these tokens',
      server: 'Could not change the village. Please try again',
    },
  },
  hi: {
    utrai: 'उतराई',
    fixed: 'मंडी की तय दर',
    missing: (c) => `उतराई दर तय नहीं: ${c} — मंडी एडमिन से Commodities में दर डलवाएं`,
    advTitle: 'ॲडव्हांस',
    amount: 'रकम',
    advLabel: 'ॲडव्हांस रकम (₹)',
    advEmpty: 'ॲडव्हांस नहीं है तो खाली छोड़ें',
    advBad: 'सही रकम डालें',
    advBig: 'ॲडव्हांस बिल की रकम से ज़्यादा नहीं',
    net: 'निव्वळ देय',
    cancel: 'रद्द करें',
    next: 'आगे',
    confTitle: 'बिल जाँचें',
    confNote: 'Confirm दबाने तक कुछ सेव नहीं होगा',
    farmer: 'किसान',
    date: 'तारीख',
    tokens: 'टोकन',
    gross: 'कुल',
    advance: 'ॲडव्हांस',
    roundOff: 'राउंड ऑफ',
    mode: 'भुगतान',
    back: '← वापस',
    confirm: '✓ Confirm करें और बिल बनाएं',
    editName: 'नाम बदलें',
    nameOnce: 'किसान का नाम सिर्फ़ एक बार बदल सकते हैं। इसके बाद सिर्फ़ एडमिन बदल सकता है।',
    newName: 'नया नाम',
    save: 'सेव करें',
    oldName: 'पुराना नाम',
    nameLocked: 'नाम बदल चुका — अब सिर्फ़ एडमिन बदल सकता है',
    nameErr: {
      edit_used: 'नाम पहले ही एक बार बदला जा चुका — अब सिर्फ़ एडमिन बदल सकता है',
      bad_name: 'नाम 2 से 80 अक्षर का हो',
      same_name: 'नया नाम पुराने जैसा ही है',
      already_billed: 'इन टोकन का बिल बन चुका है',
      server: 'नाम नहीं बदला। फिर से कोशिश करें',
    },
    village: 'गाँव',
    editVillage: 'गाँव बदलें',
    newVillage: 'नया गाँव',
    oldVillage: 'पुराना गाँव',
    villageErr: {
      bad_village: 'गाँव 2 से 80 अक्षर का हो',
      same_village: 'नया गाँव पुराने जैसा ही है',
      already_billed: 'इन टोकन का बिल बन चुका है',
      server: 'गाँव नहीं बदला। फिर से कोशिश करें',
    },
  },
  mr: {
    utrai: 'उतराई',
    fixed: 'मंडीचा ठरलेला दर',
    missing: (c) => `उतराई दर ठरलेला नाही: ${c} — मंडी ॲडमिनकडून Commodities मध्ये दर टाकून घ्या`,
    advTitle: 'ॲडव्हांस',
    amount: 'रक्कम',
    advLabel: 'ॲडव्हांस रक्कम (₹)',
    advEmpty: 'ॲडव्हांस नसेल तर रिकामे सोडा',
    advBad: 'योग्य रक्कम टाका',
    advBig: 'ॲडव्हांस बिलाच्या रकमेपेक्षा जास्त नको',
    net: 'निव्वळ देय',
    cancel: 'रद्द करा',
    next: 'पुढे',
    confTitle: 'बिल तपासा',
    confNote: 'Confirm दाबेपर्यंत काहीही सेव्ह होणार नाही',
    farmer: 'शेतकरी',
    date: 'तारीख',
    tokens: 'टोकन',
    gross: 'एकूण',
    advance: 'ॲडव्हांस',
    roundOff: 'राउंड ऑफ',
    mode: 'पेमेंट',
    back: '← मागे',
    confirm: '✓ Confirm करा आणि बिल बनवा',
    editName: 'नाव बदला',
    nameOnce: 'शेतकऱ्याचे नाव फक्त एकदाच बदलता येते. त्यानंतर फक्त ॲडमिन बदलू शकतो.',
    newName: 'नवीन नाव',
    save: 'सेव्ह करा',
    oldName: 'जुने नाव',
    nameLocked: 'नाव बदलले — आता फक्त ॲडमिन बदलू शकतो',
    nameErr: {
      edit_used: 'नाव आधीच एकदा बदलले आहे — आता फक्त ॲडमिन बदलू शकतो',
      bad_name: 'नाव 2 ते 80 अक्षरांचे असावे',
      same_name: 'नवीन नाव जुन्या नावासारखेच आहे',
      already_billed: 'या टोकनचे बिल आधीच झाले आहे',
      server: 'नाव बदलले नाही. पुन्हा प्रयत्न करा',
    },
    village: 'गाव',
    editVillage: 'गाव बदला',
    newVillage: 'नवीन गाव',
    oldVillage: 'जुने गाव',
    villageErr: {
      bad_village: 'गाव 2 ते 80 अक्षरांचे असावे',
      same_village: 'नवीन गाव जुन्या गावासारखेच आहे',
      already_billed: 'या टोकनचे बिल आधीच झाले आहे',
      server: 'गाव बदलले नाही. पुन्हा प्रयत्न करा',
    },
  },
}
export const stepText = (lang) => TEXT[lang] || TEXT.en

const n = (v) => Number(v) || 0
/** 29.49 → 29, 29.50 → 30 (worked on paise) — same as the app */
export const roundRupees = (v) => Math.round(Math.round(n(v) * 100) / 100)
/** weight × rate, rounded to paise — same as the app and the database */
export const utraiAmount = (qtl, rate) => Math.round(n(qtl) * n(rate) * 100) / 100
/** crop's fixed Utrai rate of a line (null = not set) */
export const utraiRateOf = (l) => (n(l.utrai_rate) > 0 ? n(l.utrai_rate) : null)
/** { rate, amount } of one line (rate null = not set) */
export const lineUtrai = (l) => {
  const rate = utraiRateOf(l)
  return { rate, amount: rate == null ? 0 : utraiAmount(l.total_weight_quintal, rate) }
}
/** crops in these lines that have no Utrai rate */
export const missingCrops = (lines) => [...new Set(lines.filter((l) => utraiRateOf(l) == null).map((l) => l.commodity_name || '-'))]
const fmtRate = (v) => (v === Math.round(v) ? String(v) : v.toFixed(2))

/** Read-only Utrai line on a token card:  🔒 Utrai ₹10/qtl × 8.88 qtl = − ₹88.80 */
export function UtraiLine({ lang, line }) {
  const T = stepText(lang)
  const { rate, amount } = lineUtrai(line)
  if (rate == null) {
    return (
      <div className="bp-error" style={{ margin: '8px 0' }}>
        ⚠ {T.missing(line.commodity_name || '-')}
      </div>
    )
  }
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '8px 0', padding: '8px 12px', borderRadius: 10, background: '#f1f5f9' }}>
      <span>🔒</span>
      <span style={{ flex: 1, display: 'grid' }}>
        <b style={{ fontSize: 14 }}>{T.utrai}</b>
        <small className="bp-muted">
          ₹{fmtRate(rate)}/qtl × {n(line.total_weight_quintal).toFixed(2)} qtl · {T.fixed}
        </small>
      </span>
      <b>− {inr(amount)}</b>
    </div>
  )
}

/** Advance box (only shown when the mandi's switch is ON). onDone(advance) */
export function AdvanceModal({ lang, amount, onDone, onCancel }) {
  const T = stepText(lang)
  const [v, setV] = useState('')
  const [err, setErr] = useState('')
  const adv = n(v)
  function ok() {
    if (adv < 0 || !/^\d*\.?\d{0,2}$/.test(v.trim())) return setErr(T.advBad)
    if (adv > amount) return setErr(T.advBig)
    onDone(Math.round(adv * 100) / 100)
  }
  return (
    <div className="fb-modal" role="dialog" aria-modal="true" onClick={onCancel}>
      <div className="fb-modal-box" onClick={(e) => e.stopPropagation()}>
        <h2>{T.advTitle}</h2>
        <p>
          {T.amount}: <b>₹{amount.toFixed(2)}</b>
        </p>
        <input
          className="bp-input"
          autoFocus
          inputMode="decimal"
          placeholder={T.advLabel}
          value={v}
          onChange={(e) => {
            setV(e.target.value.replace(/[^\d.]/g, ''))
            setErr('')
          }}
          onKeyDown={(e) => e.key === 'Enter' && ok()}
        />
        {err && <div className="bp-error">{err}</div>}
        <p style={{ marginTop: 10 }}>
          {T.net}: <b style={{ fontSize: 18 }}>₹{roundRupees(amount - adv).toFixed(2)}</b>
        </p>
        <p className="fb-note">{T.advEmpty}</p>
        <div className="fb-actions">
          <button type="button" className="bp-btn bp-btn-outline" onClick={onCancel}>
            {T.cancel}
          </button>
          <button type="button" className="bp-btn" onClick={ok}>
            {T.next}
          </button>
        </div>
      </div>
    </div>
  )
}

/** Farmer row of the Confirm screen: name + ✏️ (once) + grey old name.
 *  onEditName(newName) → Promise<{ ok, error }> (the page saves it and redraws the paper) */
function FarmerNameRow({ T, farmer, oldName, nameLocked, onEditName, busy }) {
  const [editing, setEditing] = useState(false)
  const [v, setV] = useState('')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const canEdit = !!onEditName && !nameLocked

  async function save() {
    const name = v.trim().replace(/\s+/g, ' ')
    if (name.length < 2 || name.length > 80) return setErr(T.nameErr.bad_name)
    if (name.toLowerCase() === String(farmer || '').trim().toLowerCase()) return setErr(T.nameErr.same_name)
    setSaving(true)
    setErr('')
    try {
      const r = await onEditName(name)
      if (r?.ok) setEditing(false)
      else setErr(T.nameErr[r?.error] || T.nameErr.server)
    } catch {
      setErr(T.nameErr.server)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ padding: '4px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: 14.5, fontWeight: 600 }}>
        <span>{T.farmer}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>{farmer || '-'}</span>
          {canEdit && !editing && (
            <button
              type="button"
              title={T.editName}
              disabled={busy}
              onClick={() => {
                setV(farmer || '')
                setErr('')
                setEditing(true)
              }}
              style={{ border: '1px solid #cbd5e1', background: '#fff', borderRadius: 8, padding: '2px 8px', cursor: 'pointer', fontSize: 13 }}
            >
              ✏️ {T.editName}
            </button>
          )}
        </span>
      </div>
      {oldName && (
        <div style={{ textAlign: 'right', color: '#94a3b8', fontSize: 12.5 }}>
          {T.oldName}: {oldName}
        </div>
      )}
      {nameLocked && <div style={{ textAlign: 'right', color: '#94a3b8', fontSize: 12 }}>{T.nameLocked}</div>}
      {editing && (
        <div style={{ display: 'grid', gap: 8, margin: '8px 0', padding: 10, borderRadius: 10, background: '#fffbeb', border: '1px solid #fde68a' }}>
          <b style={{ color: '#b45309', fontSize: 13 }}>⚠ {T.nameOnce}</b>
          <input
            className="bp-input"
            autoFocus
            maxLength={80}
            placeholder={T.newName}
            value={v}
            onChange={(e) => {
              setV(e.target.value)
              setErr('')
            }}
            onKeyDown={(e) => e.key === 'Enter' && !saving && save()}
          />
          {err && <div className="bp-error">{err}</div>}
          <div className="fb-actions">
            <button type="button" className="bp-btn bp-btn-outline" disabled={saving} onClick={() => setEditing(false)}>
              {T.cancel}
            </button>
            <button type="button" className="bp-btn" disabled={saving} onClick={save}>
              {saving ? '…' : T.save}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/** 📍 Village row of the Confirm screen (Dec 2026): village + ✏️ (any number of times) + grey old village.
 *  onEditVillage(newVillage) → Promise<{ ok, error }> */
function VillageRow({ T, village, oldVillage, onEditVillage, busy }) {
  const [editing, setEditing] = useState(false)
  const [v, setV] = useState('')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  async function save() {
    const val = v.trim().replace(/\s+/g, ' ')
    if (val.length < 2 || val.length > 80) return setErr(T.villageErr.bad_village)
    if (val.toLowerCase() === String(village || '').trim().toLowerCase()) return setErr(T.villageErr.same_village)
    setSaving(true)
    setErr('')
    try {
      const r = await onEditVillage(val)
      if (r?.ok) setEditing(false)
      else setErr(T.villageErr[r?.error] || T.villageErr.server)
    } catch {
      setErr(T.villageErr.server)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ padding: '4px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: 14.5, fontWeight: 600 }}>
        <span>{T.village}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>📍 {village || '-'}</span>
          {onEditVillage && !editing && (
            <button
              type="button"
              title={T.editVillage}
              disabled={busy}
              onClick={() => {
                setV(village || '')
                setErr('')
                setEditing(true)
              }}
              style={{ border: '1px solid #cbd5e1', background: '#fff', borderRadius: 8, padding: '2px 8px', cursor: 'pointer', fontSize: 13 }}
            >
              ✏️ {T.editVillage}
            </button>
          )}
        </span>
      </div>
      {oldVillage && (
        <div style={{ textAlign: 'right', color: '#94a3b8', fontSize: 12.5 }}>
          {T.oldVillage}: {oldVillage}
        </div>
      )}
      {editing && (
        <div style={{ display: 'grid', gap: 8, margin: '8px 0', padding: 10, borderRadius: 10, background: '#f0f9ff', border: '1px solid #bae6fd' }}>
          <input
            className="bp-input"
            autoFocus
            maxLength={80}
            placeholder={T.newVillage}
            value={v}
            onChange={(e) => {
              setV(e.target.value)
              setErr('')
            }}
            onKeyDown={(e) => e.key === 'Enter' && !saving && save()}
          />
          {err && <div className="bp-error">{err}</div>}
          <div className="fb-actions">
            <button type="button" className="bp-btn bp-btn-outline" disabled={saving} onClick={() => setEditing(false)}>
              {T.cancel}
            </button>
            <button type="button" className="bp-btn" disabled={saving} onClick={save}>
              {saving ? '…' : T.save}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Confirm screen before saving: the bill paper (paper = html) + the totals; nothing is saved before onConfirm.
 *  Optional farmer name edit: oldName, nameLocked, onEditName (see FarmerNameRow). */
export function ConfirmModal({
  lang, farmer, date, tokens, gross, utrai, advance, mode, busy, paper, onConfirm, onBack, oldName, nameLocked, onEditName,
  village, oldVillage, onEditVillage,
}) {
  const T = stepText(lang)
  const exact = Math.round((gross - utrai - advance) * 100) / 100
  const net = roundRupees(exact)
  const roundOff = Math.round((net - exact) * 100) / 100
  const row = (label, value, big) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '4px 0', fontSize: big ? 17 : 14.5, fontWeight: big ? 900 : 600 }}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  )
  return (
    <div className="fb-modal" role="dialog" aria-modal="true">
      <div className="fb-modal-box" style={{ textAlign: 'left', ...(paper ? { width: 'min(960px, 96vw)', maxWidth: '96vw', maxHeight: '96vh', overflow: 'auto' } : {}) }}>
        <h2 style={{ textAlign: 'center' }}>{T.confTitle}</h2>
        {paper && (
          <iframe
            title="PREVIEW"
            srcDoc={paper}
            style={{ width: '100%', height: '58vh', border: '1px solid #cbd5e1', borderRadius: 10, background: '#e5e7eb', marginBottom: 10 }}
          />
        )}
        <FarmerNameRow T={T} farmer={farmer} oldName={oldName} nameLocked={nameLocked} onEditName={onEditName} busy={busy} />
        {onEditVillage && <VillageRow T={T} village={village} oldVillage={oldVillage} onEditVillage={onEditVillage} busy={busy} />}
        {row(T.date, date || '-')}
        {row(T.tokens, tokens)}
        <hr />
        {row(T.gross, `₹${gross.toFixed(2)}`)}
        {row(T.utrai, `− ₹${utrai.toFixed(2)}`)}
        {advance > 0 && row(T.advance, `− ₹${advance.toFixed(2)}`)}
        {Math.abs(roundOff) >= 0.005 && row(T.roundOff, `${roundOff > 0 ? '+' : '−'} ₹${Math.abs(roundOff).toFixed(2)}`)}
        <hr />
        {row(T.net, `₹${net.toFixed(2)}`, true)}
        {row(T.mode, mode)}
        <p className="fb-note">{T.confNote}</p>
        <div className="fb-actions">
          <button type="button" className="bp-btn bp-btn-outline" disabled={busy} onClick={onBack}>
            {T.back}
          </button>
          <button type="button" className="bp-btn" disabled={busy} onClick={onConfirm}>
            {busy ? '…' : T.confirm}
          </button>
        </div>
      </div>
    </div>
  )
}