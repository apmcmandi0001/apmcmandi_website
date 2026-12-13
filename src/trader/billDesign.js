// =============================================================================
// Bill designs on the website — same drawing rules as the app (bill_design.dart):
//   the mandi's design (Admin → 🎨 Design Bill Format, table bill_format):
//   paper w × h (mm) · items: text / field / line / vline / box (mm, size in pt)
//   rows { y, h, count } · columns (one cell per bill line, repeated per row)
//   "last" items / columns only on the last page · 'page_note' = "पुढे चालू ... (1/2)"
//   No design → the standard bill (farmerBillPrint / buyerBillPrint) prints.
// Every text sits in its box (x … x + w, top at y), cut off at the box edges.
// =============================================================================

const n = (v) => Number(v) || 0
export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch])
const PT_MM = 25.4 / 72

/** paper size of a design in mm (same defaults as the app) */
export const designPaper = (layout, dw = 148, dh = 210) => ({ w: n(layout?.w) > 0 ? n(layout.w) : dw, h: n(layout?.h) > 0 ? n(layout.h) : dh })

/** Every bill prints on A5 (Nov 2026): landscape when the design is wider than tall, else portrait */
export const a5Of = (w, h) => (w > h ? { pw: 210, ph: 148, name: 'A5 landscape' } : { pw: 148, ph: 210, name: 'A5 portrait' })

/** White border kept on every side of the paper (mm). Printers cannot print the outer
 *  4–6 mm, so a design drawn to the very edge (mandi name at the top) was cut off on the
 *  website print (Nov 2026). The app's PDF is fitted by the phone's print system — no change there. */
const SAFE_MM = 5
/** extra push DOWN from the top (mm) — the design's own bottom edge is empty, so there is room */
const DOWN_MM = 0

/** one A5 page holding a design page of w × h mm — the design is shrunk a little to fit
 *  inside the safe border (never enlarged) and centred on the paper */
export function a5Section(w, h, inner) {
  const { pw, ph } = a5Of(w, h)
  const s = Math.min(1, (pw - 2 * SAFE_MM) / w, (ph - 2 * SAFE_MM) / h)
  const left = (pw - w * s) / 2
  const top = (ph - h * s) / 2 + DOWN_MM
  return `<section class="dpg" style="width:${pw}mm;height:${ph}mm"><div style="position:absolute;left:${left.toFixed(2)}mm;top:${top.toFixed(2)}mm;width:${w}mm;height:${h}mm;transform:scale(${s.toFixed(4)});transform-origin:0 0;">${inner}</div></section>`
}

/** is this a usable design? */
export const isDesign = (layout) => !!layout && Array.isArray(layout.items)

/** one text in its box: x..x+w, top at y */
export function text(it, s, y) {
  if (s === '' || s == null) return ''
  const x = n(it.x)
  const w = n(it.w) > 0 ? n(it.w) : 30
  const size = n(it.size) > 0 ? n(it.size) : 9
  const align = it.align === 'center' ? 'center' : it.align === 'right' ? 'right' : 'left'
  const sizeMm = size * PT_MM
  // like the app: a text wider than its box keeps its alignment and is cut at the box edges
  const justify = align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start'
  return `<div style="position:absolute;left:${x}mm;top:${y - sizeMm}mm;width:${w}mm;padding-top:${sizeMm}mm;overflow:hidden;display:flex;justify-content:${justify};font-size:${size}pt;line-height:1.2;font-weight:${it.bold === true ? 700 : 400}"><span style="white-space:nowrap;flex:none">${esc(s)}</span></div>`
}

/** all pages of ONE bill drawn from the design → html. values = \field, lines = \column per bill line */
export function designPages(layout, values, lines, continued) {
  const { w, h } = designPaper(layout)
  const rows = layout.rows && typeof layout.rows === 'object' ? layout.rows : null
  const per = Math.max(1, Math.round(n(rows?.count)))
  const pages = []
  for (let i = 0; i < lines.length; i += per) pages.push(lines.slice(i, i + per))
  if (!pages.length) pages.push([])

  return pages
    .map((pl, p) => {
      const last = p === pages.length - 1
      const v = { ...values, page_note: last ? '' : `${continued} (${p + 1}/${pages.length})` }
      let out = ''
      for (const it of layout.items || []) {
        if (!it || typeof it !== 'object') continue
        if (it.last === true && !last) continue
        const x = n(it.x)
        const y = n(it.y)
        const th = Math.max(0.1, n(it.thick) > 0 ? n(it.thick) : 0.3)
        if (it.kind === 'line') out += `<div style="position:absolute;left:${x}mm;top:${y - th / 2}mm;width:${n(it.w)}mm;height:0;border-top:${th}mm solid #000"></div>`
        else if (it.kind === 'vline') out += `<div style="position:absolute;left:${x - th / 2}mm;top:${y}mm;width:0;height:${n(it.h)}mm;border-left:${th}mm solid #000"></div>`
        else if (it.kind === 'box')
          out += `<div style="position:absolute;left:${x}mm;top:${y}mm;width:${n(it.w)}mm;height:${n(it.h)}mm;border:${th}mm solid #000;box-sizing:border-box"></div>`
        else if (it.kind === 'field') out += text(it, v[it.field] ?? '', y)
        else if (it.kind === 'text') out += text(it, String(it.text ?? ''), y)
      }
      if (rows && Array.isArray(layout.columns)) {
        const y0 = n(rows.y)
        const rh = n(rows.h)
        pl.forEach((line, r) => {
          for (const col of layout.columns) {
            if (!col || typeof col !== 'object') continue
            if (col.last === true && !last) continue
            out += text(col, line[col.field] ?? '', y0 + r * rh)
          }
        })
      }
      return a5Section(w, h, out)
    })
    .join('')
}

/** css for pages drawn from a design (paper = A5, no margins) */
export const designStyle = (layout, dw = 148, dh = 210) => {
  const { w, h } = designPaper(layout, dw, dh)
  return `
    @page { size: ${a5Of(w, h).name}; margin: 0; }
    .dpg { position: relative; overflow: hidden; background: #fff; margin: 0 auto 8mm; page-break-after: always;
           font-family: 'Noto Sans Devanagari', system-ui, sans-serif; color: #000; }
    /* last-of-type: a <script> comes after the last page, so :last-child never matched
       and an empty 2nd page was printed (Nov 2026) */
    .dpg:last-of-type { page-break-after: auto; break-after: auto; }
    .dpg, .dpg * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    @media print {
      html, body { margin: 0; padding: 0; }
      /* a hair shorter than the paper, so rounding never spills onto a 2nd sheet */
      .dpg { margin: 0; height: ${(a5Of(w, h).ph - 0.6).toFixed(1)}mm !important; page-break-inside: avoid; break-inside: avoid; }
    }
  `
}

/** thin black line (x … x + len at height y). Drawn as a BORDER, not a background:
 *  Chrome does not print backgrounds unless "Background graphics" is ticked */
export const hLine = (x, y, len, th) =>
  `<div style="position:absolute;left:${x}mm;top:${y - th / 2}mm;width:${len}mm;height:0;border-top:${th}mm solid #000"></div>`

/** the fixed items of a design (lines, boxes, texts, \\field) with these values */
export function designItems(layout, values) {
  let out = ''
  for (const it of layout.items || []) {
    if (!it || typeof it !== 'object') continue
    const x = n(it.x)
    const y = n(it.y)
    const th = Math.max(0.1, n(it.thick) > 0 ? n(it.thick) : 0.3)
    if (it.kind === 'line') out += hLine(x, y, n(it.w), th)
    else if (it.kind === 'vline') out += `<div style="position:absolute;left:${x - th / 2}mm;top:${y}mm;width:0;height:${n(it.h)}mm;border-left:${th}mm solid #000"></div>`
    else if (it.kind === 'box')
      out += `<div style="position:absolute;left:${x}mm;top:${y}mm;width:${n(it.w)}mm;height:${n(it.h)}mm;border:${th}mm solid #000;box-sizing:border-box"></div>`
    else if (it.kind === 'field') out += text(it, values[it.field] ?? '', y)
    else if (it.kind === 'text') out += text(it, String(it.text ?? ''), y)
  }
  return out
}