// =============================================================================
// Purchase Report print (buyer) — same as the app's "Purchase Reg. (Product Detail)"
//   A4 standing, black & white:
//   BUYER FIRM · mandi · address · From Date … To …
//   Product | Party Name (= broker) | Bags | Net Wt In | Rate | Product |
//   Total Product | Adat Comm | Bill Amount
//   • grouped by CROP → BROKER → one line per rate (bags, weight, amount added up)
//   • the broker's totals are on his first line; Bill Amount = Total Product +
//     Adat Comm (whole rupees) · Adat Comm = the crop's brokerage % (1.25%, Cotton 1%)
//   • grand total at the end. Every WEIGHED token counts (billed or not yet billed).
// =============================================================================

const n = (v) => Number(v) || 0
const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch])
const m2 = (v) => n(v).toFixed(2)
const dmy = (s) => {
  const p = String(s || '').slice(0, 10).split('-')
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : String(s || '')
}

/** rows from the server → crop → broker → rate lines (same maths as the app) */
export function purchaseBlocks(rows) {
  const crops = new Map()
  for (const r of rows) {
    const amount = Math.round(n(r.qtl) * n(r.rate) * 100) / 100
    const commission = Math.round(amount * n(r.pct)) / 100
    const crop = String(r.product || '-').toUpperCase()
    const broker = String(r.broker || '-').toUpperCase()
    if (!crops.has(crop)) crops.set(crop, new Map())
    const byBroker = crops.get(crop)
    if (!byBroker.has(broker)) byBroker.set(broker, new Map())
    const byRate = byBroker.get(broker)
    const k = n(r.rate)
    const s = byRate.get(k) || { rate: k, tokens: 0, bags: 0, qtl: 0, amount: 0, commission: 0 }
    s.tokens += 1
    s.bags += n(r.bags)
    s.qtl += n(r.qtl)
    s.amount += amount
    s.commission += commission
    byRate.set(k, s)
  }
  return [...crops.keys()].sort().map((crop) => ({
    crop,
    brokers: [...crops.get(crop).keys()].sort().map((broker) => {
      const lines = [...crops.get(crop).get(broker).values()].sort((a, b) => a.rate - b.rate)
      const total = lines.reduce((s, x) => s + x.amount, 0)
      const comm = lines.reduce((s, x) => s + x.commission, 0)
      return { broker, lines, total, comm, bill: Math.round(total + comm) }
    }),
  }))
}

const STYLE = `
  @page { size: A4 portrait; margin: 8mm 8mm 10mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, Arial, sans-serif; color: #000; }
  table { width: 100%; border-collapse: collapse; font-size: 8pt; }
  thead { display: table-header-group; }
  td, th { padding: 1.5px 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  th { text-align: left; font-weight: 700; border-top: 0.9px solid #000; border-bottom: 0.9px solid #000; }
  .r { text-align: right; }
  .h1 { text-align: center; font-weight: 700; font-size: 17pt; letter-spacing: 2.5px; }
  .h2 { text-align: center; font-size: 9pt; }
  .t { display: flex; justify-content: space-between; font-weight: 700; font-size: 10pt; margin-top: 12px; }
  tr { page-break-inside: avoid; }
  tr.first td { border-top: 0.3px solid #888; }
  tr.grand td { font-weight: 700; font-size: 8.5pt; border-top: 0.9px solid #000; border-bottom: 0.9px solid #000; }
  .note { font-size: 7pt; margin-top: 6px; }
  .bar { position: sticky; top: 0; background: #0e7490; color: #fff; padding: 8px; text-align: center; margin-bottom: 8px; }
  .bar button { font: inherit; font-weight: 700; padding: 6px 16px; border-radius: 8px; border: 0; cursor: pointer; }
  @media print { .bar { display: none; } }
`

export function purchaseHtml({ buyer, mandi, address, from, to, rows }) {
  const blocks = purchaseBlocks(rows)
  let body = ''
  const g = { bags: 0, qtl: 0, amount: 0, commission: 0, bill: 0 }
  let firstLine = true
  for (const c of blocks) {
    let firstOfCrop = true
    for (const b of c.brokers) {
      g.bill += b.bill
      b.lines.forEach((x, i) => {
        g.bags += x.bags
        g.qtl += x.qtl
        g.amount += x.amount
        g.commission += x.commission
        body += `<tr class="${i === 0 && !firstLine ? 'first' : ''}">
          <td>${firstOfCrop ? esc(c.crop) : ''}</td><td>${i === 0 ? esc(b.broker) : ''}</td>
          <td class="r">${m2(x.bags)}</td><td class="r">${m2(x.qtl)}</td><td class="r">${m2(x.rate)}</td><td class="r">${m2(x.amount)}</td>
          <td class="r">${i === 0 ? m2(b.total) : ''}</td><td class="r">${i === 0 ? m2(b.comm) : ''}</td><td class="r">${i === 0 ? m2(b.bill) : ''}</td></tr>`
        firstOfCrop = false
        firstLine = false
      })
    }
  }
  body += `<tr class="grand"><td></td><td>Total</td><td class="r">${m2(g.bags)}</td><td class="r">${m2(g.qtl)}</td><td></td>
    <td class="r">${m2(g.amount)}</td><td class="r">${m2(g.amount)}</td><td class="r">${m2(g.commission)}</td><td class="r">${m2(g.bill)}</td></tr>`
  const now = new Date()
  const p2 = (v) => String(v).padStart(2, '0')
  const printed = `${p2(now.getDate())}-${p2(now.getMonth() + 1)}-${now.getFullYear()} ${p2(now.getHours())}:${p2(now.getMinutes())}`

  return `<!doctype html><html><head><meta charset="utf-8"><title>Purchase_Report_${esc(from)}_${esc(to)}</title>
  <style>${STYLE}</style></head><body>
  <div class="bar"><button onclick="window.print()">Print / Save PDF</button></div>
  <div class="h1">${esc(String(buyer || '').toUpperCase())}</div>
  <div class="h2">${esc(String(mandi || '').toUpperCase())}</div>
  ${address ? `<div class="h2">${esc(String(address).toUpperCase())}</div>` : ''}
  <div class="t"><span>Purchase Reg. (Product Detail)<br>From Date ${esc(dmy(from))} To ${esc(dmy(to))}</span></div>
  <table>
    <colgroup><col style="width:11%"><col style="width:22%"><col style="width:7%"><col style="width:9%"><col style="width:9%">
      <col style="width:12%"><col style="width:12%"><col style="width:9%"><col style="width:11%"></colgroup>
    <thead><tr><th>Product</th><th>Party Name</th><th class="r">Bags</th><th class="r">Net Wt In</th><th class="r">Rate</th>
      <th class="r">Product</th><th class="r">Total Product</th><th class="r">Adat Comm</th><th class="r">Bill Amount</th></tr></thead>
    <tbody>${body}</tbody>
  </table>
  <div class="note">Printed ${printed} | Product = Net Wt x Rate | Bill Amount = Total Product + Adat Comm</div>
  <script>setTimeout(function(){ window.print() }, 300)</script>
  </body></html>`
}

/** Fills an already opened window (open it on the click so it is not blocked) */
export function printPurchase(data, win) {
  const w = win || window.open('', '_blank', 'width=900,height=900')
  if (!w) return false
  w.document.open()
  w.document.write(purchaseHtml(data))
  w.document.close()
  return true
}