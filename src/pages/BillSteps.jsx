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

/** Confirm screen before saving: the bill paper (paper = html) + the totals; nothing is saved before onConfirm. */
export function ConfirmModal({ lang, farmer, date, tokens, gross, utrai, advance, mode, busy, paper, onConfirm, onBack }) {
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
        {row(T.farmer, farmer || '-')}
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