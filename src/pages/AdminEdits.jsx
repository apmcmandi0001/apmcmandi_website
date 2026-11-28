import { useEffect, useState } from 'react'
import { prettyDate } from '../data'
import { fetchAdminEdits } from '../trader/brokerHomeApi'

// =============================================================================
// "Edited by admin" (broker, website) — same as the app:
//   The mandi admin can change a token's Entry / Auction / Weight even after the
//   bills are made (the bills update by themselves, same numbers). The broker
//   sees those changes here — never on a printed bill.
//   • AdminEditsNotice → orange strip on the dashboard "⚠ 3 tokens edited by
//     admin" (tap = open). Once opened they count as seen (saved in this
//     browser); then it is a small grey link.
//   • default AdminEditsList → last 30 days, per token every change
//     (what, old → new, when). Tap a token = open its details.
// =============================================================================

const TEXT = {
  en: {
    notice: (n) => `${n} token${n > 1 ? 's' : ''} edited by admin`,
    tap: 'Tap to see what changed',
    link: 'Admin changes',
    title: 'Edited by admin',
    back: '← Dashboard',
    sub: 'Changes the admin made to your tokens in the last 30 days. The bills were updated by themselves (same bill numbers).',
    none: 'No admin changes in the last 30 days',
    isNew: 'New',
    entry: 'Entry',
    auction: 'Auction',
    weight: 'Weight',
    admin: 'Admin',
    wait: 'Please wait…',
    load: 'Could not load. Please try again',
  },
  hi: {
    notice: (n) => `एडमिन ने ${n} टोकन बदले`,
    tap: 'देखने के लिए टैप करें',
    link: 'एडमिन के बदलाव',
    title: 'एडमिन के बदलाव',
    back: '← डैशबोर्ड',
    sub: 'पिछले 30 दिन में एडमिन ने आपके टोकन में ये बदलाव किए। बिल अपने आप ठीक हो गए हैं (वही बिल नंबर)।',
    none: 'पिछले 30 दिन में कोई बदलाव नहीं',
    isNew: 'नया',
    entry: 'एंट्री',
    auction: 'लिलाव',
    weight: 'तोल',
    admin: 'एडमिन',
    wait: 'कृपया रुकें…',
    load: 'नहीं खुला। फिर से कोशिश करें',
  },
  mr: {
    notice: (n) => `ॲडमिनने ${n} टोकन बदलले`,
    tap: 'पाहण्यासाठी टॅप करा',
    link: 'ॲडमिनचे बदल',
    title: 'ॲडमिनचे बदल',
    back: '← डॅशबोर्ड',
    sub: 'मागील 30 दिवसांत ॲडमिनने तुमच्या टोकनमध्ये हे बदल केले. बिले आपोआप दुरुस्त झाली (तेच बिल नंबर).',
    none: 'मागील 30 दिवसांत कोणताही बदल नाही',
    isNew: 'नवीन',
    entry: 'एंट्री',
    auction: 'लिलाव',
    weight: 'तोल',
    admin: 'ॲडमिन',
    wait: 'कृपया थांबा…',
    load: 'उघडले नाही. पुन्हा प्रयत्न करा',
  },
}

const ORANGE = '#b45309'
const ORANGE_SOFT = '#fef3c7'
const seenKey = (acc) => `apmc_admin_edits_seen_${acc.profile_id || acc.login_id || acc.name || ''}_${acc.mandi_name || ''}`
const getSeen = (acc) => {
  try {
    const d = new Date(localStorage.getItem(seenKey(acc)) || '')
    return isNaN(d) ? null : d
  } catch {
    return null
  }
}
const newest = (rows) => rows.map((r) => new Date(r.last_at)).filter((d) => !isNaN(d)).sort((a, b) => b - a)[0] || null
const isNewRow = (r, seen) => {
  const d = new Date(r.last_at)
  return !isNaN(d) && (!seen || d > seen)
}
const two = (v) => String(v).padStart(2, '0')
const when = (v) => {
  const d = new Date(v)
  if (isNaN(d)) return '-'
  const h = d.getHours() % 12 || 12
  return `${two(d.getDate())}-${two(d.getMonth() + 1)}-${d.getFullYear()} ${two(h)}:${two(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`
}
const val = (v) => (String(v ?? '').trim() === '' ? '—' : String(v))

/** Orange strip on the broker dashboard (nothing when there are no changes) */
export function AdminEditsNotice({ lang, acc, onOpen }) {
  const T = TEXT[lang] || TEXT.en
  const [rows, setRows] = useState([])

  useEffect(() => {
    let alive = true
    fetchAdminEdits(acc.token)
      .then((d) => alive && setRows(Array.isArray(d) ? d : []))
      .catch(() => {}) // nothing shown if it can't load
    return () => {
      alive = false
    }
  }, [acc.token])

  if (!rows.length) return null
  const seen = getSeen(acc)
  const unseen = rows.filter((r) => isNewRow(r, seen)).length

  if (unseen === 0) {
    return (
      <button type="button" className="tp-link" style={{ margin: '10px 0', fontWeight: 700, color: '#64748b' }} onClick={onOpen}>
        🕘 {T.link} ({rows.length})
      </button>
    )
  }
  return (
    <button
      type="button"
      onClick={onOpen}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        width: '100%',
        margin: '10px 0',
        padding: '12px 14px',
        borderRadius: 14,
        background: ORANGE_SOFT,
        border: `1.5px solid ${ORANGE}88`,
        cursor: 'pointer',
        textAlign: 'left',
        font: 'inherit',
      }}
    >
      <span style={{ fontSize: 24 }}>📝</span>
      <span style={{ flex: 1, display: 'grid' }}>
        <b style={{ color: ORANGE, fontSize: 15.5 }}>{T.notice(unseen)}</b>
        <small className="bp-muted">{T.tap}</small>
      </span>
      <b style={{ color: ORANGE }}>›</b>
    </button>
  )
}

/** The list: last 30 days, per token every change */
export default function AdminEditsList({ lang, acc, onBack, onExpired, onOpenToken }) {
  const T = TEXT[lang] || TEXT.en
  const [rows, setRows] = useState([])
  const [seenBefore] = useState(() => getSeen(acc))
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    let alive = true
    fetchAdminEdits(acc.token)
      .then((d) => {
        if (!alive) return
        const list = Array.isArray(d) ? d : []
        setRows(list)
        const top = newest(list)
        if (top) {
          try {
            localStorage.setItem(seenKey(acc), top.toISOString())
          } catch {
            /* private window */
          }
        }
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
  }, [acc.token])

  const step = (s) => ({ entry: T.entry, auction: T.auction, weight: T.weight })[s] || s || '-'

  return (
    <div className="bp-card">
      <div className="bp-top">
        <div>
          <div className="bp-muted">{acc.name}</div>
          <h1 className="bp-name">📝 {T.title}</h1>
          <div className="bp-muted bp-small">{T.sub}</div>
        </div>
        <button type="button" className="bp-btn bp-btn-outline" onClick={onBack}>
          {T.back}
        </button>
      </div>

      {msg && <div className="bp-error">{msg}</div>}
      {loading ? (
        <div className="bp-empty">{T.wait}</div>
      ) : rows.length === 0 ? (
        <div className="bp-empty">{T.none}</div>
      ) : (
        <div className="bp-list">
          {rows.map((r, k) => {
            const fresh = isNewRow(r, seenBefore)
            return (
              <button
                key={`${r.token_id || r.token_number}-${k}`}
                type="button"
                onClick={() => onOpenToken(r.token_number, String(r.token_date || '').slice(0, 10))}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  font: 'inherit',
                  cursor: 'pointer',
                  background: '#fff',
                  borderRadius: 14,
                  padding: 14,
                  border: fresh ? `1.6px solid ${ORANGE}` : '1px solid var(--bp-line, #dbe7ea)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <b className="bp-tag" style={{ fontSize: 15 }}>
                    #{r.token_number}
                  </b>
                  <span style={{ flex: 1, minWidth: 0, display: 'grid' }}>
                    <b style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.farmer_name || '-'}</b>
                    <small className="bp-muted">
                      {r.commodity_name || '-'} · {prettyDate(String(r.token_date || '').slice(0, 10), lang)}
                    </small>
                  </span>
                  {fresh && (
                    <span style={{ background: ORANGE, color: '#fff', borderRadius: 999, padding: '2px 10px', fontSize: 12, fontWeight: 800 }}>
                      {T.isNew}
                    </span>
                  )}
                </div>
                {(r.edits || []).map((e, i) => (
                  <div key={i} style={{ marginTop: 6, padding: '8px 10px', background: '#f8fafc', borderRadius: 10 }}>
                    <b style={{ fontSize: 13.5 }}>
                      {step(e.step)} · {e.field || '-'}
                    </b>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', fontSize: 14 }}>
                      <span style={{ color: '#b91c1c', textDecoration: 'line-through' }}>{val(e.old)}</span>
                      <span className="bp-muted">→</span>
                      <b style={{ color: '#15803d' }}>{val(e.new)}</b>
                    </div>
                    <small className="bp-muted">
                      {T.admin} · {when(e.at)}
                    </small>
                  </div>
                ))}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}