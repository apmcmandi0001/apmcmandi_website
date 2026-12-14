import { supabase } from '../data'
import { dmy, initialsOf } from './sellerRegisterPrint'

// =============================================================================
// Buyer Register (broker, website) — same as the app's Buyer Register:
//   fetchBuyerRegister → server function broker_web_buyer_register (own bills only)
//   buyerRows          → server rows → register rows (same maths as the app)
//   printBuyerRegister → A5 landscape print window ("Save as PDF" also works)
//   firm · "Buyer Register by UP" · From – To (· buyer name when one buyer picked)
//   Bill No · Buyer Name · Mobile · Crop · Bags · Qtl · Amount · Brokerage · TDS · Total
//   day by day: date · bills · Day Total, then Grand Total. Heading repeats on every page.
// =============================================================================

async function call(fn, params) {
  if (!supabase) throw new Error('offline')
  const { data, error } = await supabase.rpc(fn, params)
  if (error) {
    if (String(error.message).includes('SESSION_EXPIRED')) throw new Error('SESSION_EXPIRED')
    throw error
  }
  return data
}

/** { ok, firm, rows:[…] } */
export const fetchBuyerRegister = (token, from, to) =>
  call('broker_web_buyer_register', { p_token: token, p_from: from, p_to: to })

const n = (v) => Number(v) || 0
const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch])
const i0 = (v) => String(Math.round(n(v)))
const q2 = (v) => n(v).toFixed(2)

/** server rows → register rows */
export function buyerRows(data) {
  const ini = initialsOf(data?.firm)
  return (data?.rows || [])
    .map((b) => {
      const amount = n(b.amount)
      const brokerage = n(b.brokerage)
      const tds = n(b.tds)
      return {
        id: b.id,
        billNo: b.bill_code || (ini ? `${ini}/${b.bill_no}` : String(b.bill_no ?? '')),
        sort: n(b.bill_no),
        date: String(b.bill_date || '').slice(0, 10),
        buyerId: b.buyer_id || '',
        buyer: String(b.buyer || '-').trim(),
        phone: String(b.phone || '').trim(),
        crops: b.crops || '-',
        bags: Math.round(n(b.bags)),
        qtl: n(b.qtl),
        amount,
        brokerage,
        tds,
        total: n(b.total) > 0 ? n(b.total) : amount + brokerage - tds,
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
  tr.tot td { font-weight: 700; font-size: 8.4pt; border-top: 0.6px solid #000; border-bottom: 0.8px solid #000; }
  td.buyer { max-width: 34mm; } td.crop { max-width: 22mm; }
  .bar { position: sticky; top: 0; background: #0e7490; color: #fff; padding: 8px; text-align: center; font-family: system-ui; margin-bottom: 8px; }
  .bar button { font: inherit; font-weight: 700; padding: 6px 16px; border-radius: 8px; border: 0; cursor: pointer; }
  @media print { .bar { display: none; } }
`

export function buyerRegisterHtml({ firm, from, to, rows, onlyBuyer }) {
  const ini = initialsOf(firm)
  const totalRow = (label, list) =>
    `<tr class="tot"><td colspan="4" class="r">${esc(label)}</td><td class="r">${sum(list, 'bags')}</td>
     <td class="r">${q2(sum(list, 'qtl'))}</td><td class="r">${i0(sum(list, 'amount'))}</td>
     <td class="r">${i0(sum(list, 'brokerage'))}</td><td class="r">${i0(sum(list, 'tds'))}</td>
     <td class="r">${i0(sum(list, 'total'))}</td></tr>`

  const days = new Map()
  for (const r of rows) {
    if (!days.has(r.date)) days.set(r.date, [])
    days.get(r.date).push(r)
  }
  let body = ''
  for (const [d, list] of days) {
    body += `<tr class="date"><td colspan="10">${esc(dmy(d))}</td></tr>`
    body += list
      .map(
        (r) => `<tr><td>${esc(r.billNo)}</td><td class="buyer">${esc(r.buyer)}</td><td>${esc(r.phone)}</td>
        <td class="crop">${esc(r.crops)}</td><td class="r">${r.bags}</td><td class="r">${q2(r.qtl)}</td>
        <td class="r">${i0(r.amount)}</td><td class="r">${i0(r.brokerage)}</td><td class="r">${i0(r.tds)}</td>
        <td class="r">${i0(r.total)}</td></tr>`,
      )
      .join('')
    body += totalRow('Day Total', list)
  }
  if (!rows.length) body += `<tr><td colspan="10">No buyer bills in these dates</td></tr>`
  body += totalRow('Grand Total', rows)

  return `<!doctype html><html><head><meta charset="utf-8"><title>Buyer_Register_${esc(from)}_${esc(to)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;700&display=swap" rel="stylesheet">
  <style>${STYLE}</style></head><body>
  <div class="bar"><button onclick="window.print()">Print / Save PDF</button></div>
  <table>
    <colgroup><col style="width:9%"><col style="width:20%"><col style="width:10%"><col style="width:12%"><col style="width:6%">
      <col style="width:8%"><col style="width:10%"><col style="width:8%"><col style="width:7%"><col style="width:10%"></colgroup>
    <thead>
      <tr class="firm"><td colspan="10">${esc(firm)}</td></tr>
      <tr class="sub"><td colspan="10"><b>Buyer Register by ${esc(ini || firm)}</b>${onlyBuyer ? ` &nbsp;·&nbsp; <b>${esc(onlyBuyer)}</b>` : ''}</td></tr>
      <tr class="sub"><td colspan="10" style="padding-bottom:4px">From Date ${esc(dmy(from))} To ${esc(dmy(to))}</td></tr>
      <tr><th>Bill No</th><th>Buyer Name</th><th>Mobile</th><th>Crop</th><th class="r">Bags</th><th class="r">Qtl</th>
        <th class="r">Amount</th><th class="r">Brokerage</th><th class="r">TDS</th><th class="r">Total</th></tr>
    </thead>
    <tbody>${body}</tbody>
  </table>
  <script>document.fonts && document.fonts.ready.then(function(){ setTimeout(function(){ window.print() }, 300) })</script>
  </body></html>`
}

export function printBuyerRegister(data) {
  const w = window.open('', '_blank', 'width=1000,height=800')
  if (!w) return false
  w.document.open()
  w.document.write(buyerRegisterHtml(data))
  w.document.close()
  return true
}
