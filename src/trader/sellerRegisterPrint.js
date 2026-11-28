import { isDesign, designPaper, designStyle, designItems, text as cell, hLine } from './billDesign'

// =============================================================================
// Seller Register print (broker) — same as the app's register (A5 landscape):
//   firm · "Seller Register by UP" · From – To
//   Bill No · Seller Name · City · Kgs · Bill Amt · Hamali · Advance · Cash Pay ·
//   Farmer Pay · Mode · Amount / Chq No (blank line when not CASH)
//   day by day: date · "Other Exp" · bills · Total · Total, then Grand Total and
//   "Total + Advance" (Cash Pay total + Advance total = full amount).
//   Opens a print window; "Save as PDF" also works. Heading repeats on every page.
//   The mandi's own Seller Register design (Admin → Print Formats → 🎨 Design) is
//   used when saved — same rules as the app (seller_register_pdf.dart).
// =============================================================================

const n = (v) => Number(v) || 0
const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch])
const i0 = (v) => String(Math.round(n(v)))
const q2 = (v) => n(v).toFixed(2)
export const dmy = (s) => {
  const p = String(s || '').slice(0, 10).split('-')
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : String(s || '')
}
/** "Uday Patil" → "UP" */
export const initialsOf = (firm) =>
  String(firm || '')
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .map((w) => w[0].toUpperCase())
    .slice(0, 3)
    .join('')

/** server rows → register rows (same maths as the app) */
export function registerRows(data) {
  const ini = initialsOf(data?.firm)
  return (data?.rows || [])
    .map((b) => {
      const advance = n(b.advance)
      const net = b.net_total != null ? n(b.net_total) : Math.round(Math.round((n(b.net_lines) - advance) * 100) / 100)
      return {
        id: b.id,
        billNo: b.bill_code || (ini ? `${ini}/${b.bill_no}` : String(b.bill_no)),
        sort: n(b.bill_no),
        date: String(b.bill_date || '').slice(0, 10),
        seller: String(b.farmer_name || '-').trim(),
        city: b.city || '-',
        mode: String(b.payment_mode || 'CASH').toUpperCase(),
        qtl: n(b.qtl),
        billAmt: n(b.bill_amt),
        hamali: n(b.hamali),
        advance,
        net,
      }
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.sort - b.sort)
}

const sum = (rows, k) => rows.reduce((s, r) => s + n(r[k]), 0)

const STYLE = `
  @page { size: A5 landscape; margin: 7mm 8mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: 'Noto Sans Devanagari', system-ui, sans-serif; color: #000; }
  table { width: 100%; border-collapse: collapse; font-size: 7.8pt; }
  thead { display: table-header-group; }
  td, th { padding: 1px 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  th { font-weight: 700; font-size: 7.6pt; text-align: left; border-top: 0.8px solid #000; border-bottom: 0.8px solid #000; }
  .r { text-align: right; }
  .firm td { text-align: center; font-weight: 700; font-size: 15pt; padding: 0 0 6px; }
  .sub td { font-size: 9pt; padding: 0; }
  .sub b { font-size: 9.5pt; }
  tr { page-break-inside: avoid; }
  tr.date td { font-weight: 700; font-size: 8.6pt; padding-top: 4px; }
  tr.group td { font-weight: 700; font-size: 8.2pt; }
  tr.tot td { font-weight: 700; font-size: 8.4pt; }
  tr.gt td { border-top: 0.6px solid #000; }
  tr.day td, tr.grand td, tr.full td { border-bottom: 0.8px solid #000; }
  .chq { display: inline-block; width: 34mm; border-bottom: 0.6px solid #000; height: 8px; }
  td.seller { max-width: 26mm; } td.city { max-width: 20mm; }
  .bar { position: sticky; top: 0; background: #0e7490; color: #fff; padding: 8px; text-align: center; font-family: system-ui; margin-bottom: 8px; }
  .bar button { font: inherit; font-weight: 700; padding: 6px 16px; border-radius: 8px; border: 0; cursor: pointer; }
  @media print { .bar { display: none; } }
`

// ---------------------------------------------------------------- drawn from the saved design (same as the app)
const SR_H = { date: 1.21, group: 1.02, row: 1.0, group_total: 1.21, day_total: 1.17, grand_total: 1.36, full_total: 1.36 }
const SR_SUM = ['kgs', 'bill_amt', 'hamali', 'advance', 'cash_pay', 'farmer_pay']
const PT_MM = 25.4 / 72

/** every printed line, in order (date · "Other Exp" · bills · Total · Total … Grand · Total + Advance) */
function registerLines(rows) {
  const out = []
  const tot = (kind, list) => ({
    kind,
    qtl: sum(list, 'qtl'),
    amt: sum(list, 'billAmt'),
    ham: sum(list, 'hamali'),
    adv: sum(list, 'advance'),
    cash: sum(list, 'net'),
    farm: sum(list, 'net'),
  })
  const days = new Map()
  for (const r of rows) {
    if (!days.has(r.date)) days.set(r.date, [])
    days.get(r.date).push(r)
  }
  for (const [d, list] of days) {
    out.push({ kind: 'date', text: dmy(d) })
    out.push({ kind: 'group', text: 'Other Exp' })
    for (const r of list) out.push({ kind: 'row', r })
    out.push(tot('group_total', list))
    out.push(tot('day_total', list))
  }
  if (!rows.length) out.push({ kind: 'group', text: 'No farmer bills in these dates' })
  out.push(tot('grand_total', rows))
  const adv = sum(rows, 'advance')
  const full = sum(rows, 'net') + adv
  out.push({ kind: 'full_total', adv, cash: full, farm: full })
  return out
}

function designRegisterPages(layout, { firm, from, to, rows }) {
  const ini = initialsOf(firm)
  const rowsCfg = layout.rows && typeof layout.rows === 'object' ? layout.rows : {}
  const rh = n(rowsCfg.h) > 0 ? n(rowsCfg.h) : 3.6
  const room = (n(rowsCfg.count) > 0 ? n(rowsCfg.count) : 29) * rh
  const pages = []
  let cur = []
  let used = 0
  for (const l of registerLines(rows)) {
    const lh = (SR_H[l.kind] || 1) * rh
    if (used + lh > room + 0.01 && cur.length) {
      pages.push(cur)
      cur = []
      used = 0
    }
    cur.push(l)
    used += lh
  }
  pages.push(cur)

  const cols = (layout.columns || []).filter((x) => x && typeof x === 'object')
  const col = (f) => cols.find((x) => x.field === f)
  const first = col('bill_no') || cols[0] || { x: 10, size: 8 }
  const sumCols = cols.filter((x) => SR_SUM.includes(x.field))
  const left = cols.reduce((m, x) => Math.min(m, n(x.x)), n(first.x)) - 4
  const right = cols.reduce((m, x) => Math.max(m, n(x.x) + n(x.w)), left + 10)
  const numL = sumCols.length ? sumCols.reduce((m, x) => Math.min(m, n(x.x)), 999) : n(first.x) + 40
  const numR = sumCols.length ? sumCols.reduce((m, x) => Math.max(m, n(x.x) + n(x.w)), 0) : right
  const fs = n(first.size) > 0 ? n(first.size) : 7.8
  const mid = (y, lh, size) => y + (lh - size * PT_MM * 1.2) / 2
  const { w, h } = designPaper(layout, 210, 148)

  return pages
    .map((lines, p) => {
      let out = designItems(layout, {
        firm,
        title: `Seller Register by ${ini || firm}`,
        from_to: `From Date ${dmy(from)} To ${dmy(to)}`,
        page_no: `Page : ${p + 1}`,
      })
      let y = n(rowsCfg.y) > 0 ? n(rowsCfg.y) : 35
      for (const l of lines) {
        const lh = (SR_H[l.kind] || 1) * rh
        if (l.kind === 'date') {
          out += cell({ x: Math.max(0, n(first.x) - 4.2), w: 60, size: fs + 0.8, bold: true }, l.text, mid(y, lh, fs + 0.8) + 0.3)
        } else if (l.kind === 'group') {
          out += cell({ x: Math.max(0, n(first.x) - 3.2), w: 90, size: fs + 0.4, bold: true }, l.text, mid(y, lh, fs + 0.4))
        } else if (l.kind === 'row') {
          const r = l.r
          const v = {
            bill_no: r.billNo,
            seller: r.seller,
            city: r.city,
            kgs: q2(r.qtl),
            bill_amt: i0(r.billAmt),
            hamali: i0(r.hamali),
            advance: r.advance > 0.004 ? i0(r.advance) : '',
            cash_pay: i0(r.net),
            farmer_pay: i0(r.net),
            mode: r.mode,
          }
          for (const x of cols) {
            if (x.field === 'chq') {
              if (r.mode !== 'CASH') out += hLine(n(x.x), y + lh * 0.78, n(x.w), 0.18)
            } else {
              const size = n(x.size) > 0 ? n(x.size) : 7.8
              out += cell(x, v[x.field] ?? '', mid(y, lh, size))
            }
          }
        } else if (l.kind === 'full_total') {
          const size = fs + 0.6
          const pay = cols.filter((x) => x.field === 'cash_pay' || x.field === 'farmer_pay')
          const labelR = pay.length ? pay.reduce((m, x) => Math.min(m, n(x.x)), 999) - 2 : numR - 30
          out += cell(
            { x: labelR - 70, w: 68, size, bold: true, align: 'right' },
            `Total + Advance (${i0(l.cash - l.adv)} + ${i0(l.adv)})`,
            mid(y, lh, size),
          )
          for (const x of pay) out += cell({ ...x, size, bold: true }, i0(l.cash), mid(y, lh, size))
          out += hLine(left, y + lh - 0.2, right - left, 0.25)
        } else {
          const size = fs + 0.6
          if (l.kind === 'group_total') out += hLine(numL, y + 0.2, numR - numL, 0.18)
          out += cell({ x: numL - 27, w: 25, size, bold: true, align: 'right' }, 'Total', mid(y, lh, size))
          const v = {
            kgs: q2(l.qtl),
            bill_amt: i0(l.amt),
            hamali: i0(l.ham),
            advance: l.adv > 0.004 ? i0(l.adv) : '',
            cash_pay: i0(l.cash),
            farmer_pay: i0(l.farm),
          }
          for (const x of sumCols) out += cell({ ...x, size, bold: true }, v[x.field] ?? '', mid(y, lh, size))
          if (l.kind !== 'group_total') out += hLine(left, y + lh - 0.2, right - left, 0.25)
        }
        y += lh
      }
      return `<section class="dpg" style="width:${w}mm;height:${h}mm">${out}</section>`
    })
    .join('')
}

export function sellerRegisterHtml({ firm, from, to, rows, design }) {
  if (isDesign(design)) {
    return `<!doctype html><html><head><meta charset="utf-8"><title>Seller_Register_${esc(from)}_${esc(to)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;700&display=swap" rel="stylesheet">
  <style>body{margin:0;background:#e5e7eb}${designStyle(design, 210, 148)}
  .bar { position: sticky; top: 0; background: #0e7490; color: #fff; padding: 8px; text-align: center; font-family: system-ui; margin-bottom: 8px; z-index: 2; }
  .bar button { font: inherit; font-weight: 700; padding: 6px 16px; border-radius: 8px; border: 0; cursor: pointer; }
  @media print { body { background: #fff; } .bar { display: none; } }</style></head><body>
  <div class="bar"><button onclick="window.print()">Print / Save PDF</button></div>
  ${designRegisterPages(design, { firm, from, to, rows })}
  <script>document.fonts && document.fonts.ready.then(function(){ setTimeout(function(){ window.print() }, 300) })</script>
  </body></html>`
  }
  const ini = initialsOf(firm)
  const totalRow = (cls, list) =>
    `<tr class="tot ${cls}"><td colspan="3" class="r">Total</td><td class="r">${q2(sum(list, 'qtl'))}</td><td class="r">${i0(sum(list, 'billAmt'))}</td>
     <td class="r">${i0(sum(list, 'hamali'))}</td><td class="r">${sum(list, 'advance') > 0.004 ? i0(sum(list, 'advance')) : ''}</td>
     <td class="r">${i0(sum(list, 'net'))}</td><td class="r">${i0(sum(list, 'net'))}</td><td></td><td></td></tr>`

  const days = new Map()
  for (const r of rows) {
    if (!days.has(r.date)) days.set(r.date, [])
    days.get(r.date).push(r)
  }
  let body = ''
  for (const [d, list] of days) {
    body += `<tr class="date"><td colspan="11">${esc(dmy(d))}</td></tr><tr class="group"><td colspan="11">Other Exp</td></tr>`
    body += list
      .map(
        (r) => `<tr><td>${esc(r.billNo)}</td><td class="seller">${esc(r.seller)}</td><td class="city">${esc(r.city)}</td>
        <td class="r">${q2(r.qtl)}</td><td class="r">${i0(r.billAmt)}</td><td class="r">${i0(r.hamali)}</td>
        <td class="r">${r.advance > 0.004 ? i0(r.advance) : ''}</td><td class="r">${i0(r.net)}</td><td class="r">${i0(r.net)}</td>
        <td>${esc(r.mode)}</td><td>${r.mode !== 'CASH' ? '<span class="chq"></span>' : ''}</td></tr>`,
      )
      .join('')
    body += totalRow('gt', list) + totalRow('day', list)
  }
  if (!rows.length) body += `<tr class="group"><td colspan="11">No farmer bills in these dates</td></tr>`
  body += totalRow('grand', rows)
  const adv = sum(rows, 'advance')
  const full = sum(rows, 'net') + adv
  body += `<tr class="tot full"><td colspan="7" class="r">Total + Advance  (${i0(full - adv)} + ${i0(adv)})</td>
    <td class="r">${i0(full)}</td><td class="r">${i0(full)}</td><td></td><td></td></tr>`

  return `<!doctype html><html><head><meta charset="utf-8"><title>Seller_Register_${esc(from)}_${esc(to)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;700&display=swap" rel="stylesheet">
  <style>${STYLE}</style></head><body>
  <div class="bar"><button onclick="window.print()">Print / Save PDF</button></div>
  <table>
    <colgroup><col style="width:9%"><col style="width:15%"><col style="width:11%"><col style="width:7%"><col style="width:8%">
      <col style="width:7%"><col style="width:7%"><col style="width:8%"><col style="width:8%"><col style="width:8%"><col style="width:12%"></colgroup>
    <thead>
      <tr class="firm"><td colspan="11">${esc(firm)}</td></tr>
      <tr class="sub"><td colspan="11"><b>Seller Register by ${esc(ini || firm)}</b></td></tr>
      <tr class="sub"><td colspan="11" style="padding-bottom:4px">From Date ${esc(dmy(from))} To ${esc(dmy(to))}</td></tr>
      <tr><th>Bill No</th><th>Seller Name</th><th>City</th><th class="r">Kgs</th><th class="r">Bill Amt</th><th class="r">Hamali</th>
        <th class="r">Advance</th><th class="r">Cash Pay</th><th class="r">Farmer Pay</th><th>Mode</th><th>Amount Chq No</th></tr>
    </thead>
    <tbody>${body}</tbody>
  </table>
  <script>document.fonts && document.fonts.ready.then(function(){ setTimeout(function(){ window.print() }, 300) })</script>
  </body></html>`
}

export function printSellerRegister(data) {
  const w = window.open('', '_blank', 'width=1000,height=800')
  if (!w) return false
  w.document.open()
  w.document.write(sellerRegisterHtml(data))
  w.document.close()
  return true
}