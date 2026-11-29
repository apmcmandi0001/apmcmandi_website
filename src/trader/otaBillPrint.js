// =============================================================================
// ओटा बिल / Ota Bill print — same paper as the app (A5 standing)
//   top: mandi · "ओटा बिल" · date · buyer
//   commodity-wise blocks (most quintals first): crop heading · lines
//   ओटा नं. | दलाल | नग | चुंगड | एकूण वजन | भाव · crop total (lots · bags · chungad · qtl · average rate)
//   (Nov 2026: + नग = number of bags, चुंगड = chungad kg, from the weight slip)
//   bottom: grand total.  Opens a print window; "Save as PDF" also works.
// =============================================================================

const n = (v) => Number(v) || 0
const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch])
const rate = (r) => (n(r) === Math.round(n(r)) ? String(Math.round(n(r))) : n(r).toFixed(2))
const kg = (v) => (v == null || v === '' ? '' : n(v) === Math.round(n(v)) ? String(Math.round(n(v))) : n(v).toFixed(2))

/** lines = [{ ota, crop, broker, bags, chungad, qtl, rate }] (already sorted by Ota No.) → crop blocks, most quintals first */
export function otaBlocks(lines) {
  const map = new Map()
  for (const l of lines) {
    if (!map.has(l.crop)) map.set(l.crop, [])
    map.get(l.crop).push(l)
  }
  return [...map.entries()]
    .map(([crop, ls]) => {
      const qtl = ls.reduce((s, l) => s + n(l.qtl), 0)
      const avg = qtl > 0 ? ls.reduce((s, l) => s + n(l.qtl) * n(l.rate), 0) / qtl : 0
      const bags = ls.reduce((s, l) => s + n(l.bags), 0)
      const chungad = ls.reduce((s, l) => s + n(l.chungad), 0)
      return { crop, lines: ls, qtl, avg, bags, chungad }
    })
    .sort((a, b) => b.qtl - a.qtl)
}

const STYLE = `
  @page { size: A5 portrait; margin: 8mm 7mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: 'Noto Sans Devanagari', system-ui, sans-serif; color: #000; }
  .h1 { text-align: center; font-weight: 700; font-size: 14pt; }
  .h2 { text-align: center; font-weight: 700; font-size: 12pt; margin: 2px 0 4px; }
  .info { display: flex; justify-content: space-between; gap: 10px; font-weight: 700; font-size: 10.5pt;
          border-top: 1.2px solid #000; padding: 4px 0 6px; }
  table { width: 100%; border-collapse: collapse; font-size: 10pt; }
  thead { display: table-header-group; }
  th { border: 1px solid #000; font-size: 9.5pt; padding: 2px 4px; text-align: left; }
  td { border-left: 1px solid #000; border-right: 1px solid #000; padding: 1px 4px; height: 5.2mm; }
  th.r, td.r { text-align: right; }
  td.b { max-width: 46mm; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  tr { page-break-inside: avoid; }
  tr.crop td { background: #e8e8e8; font-weight: 700; font-size: 10.5pt; border: 1px solid #000; }
  tr.sub td, tr.grand td { font-weight: 700; border-top: 1px solid #000; border-bottom: 1px solid #000; }
  tr.sub td.l, tr.grand td.l { text-align: right; font-size: 9.5pt; }
  tr.grand td { background: #e8e8e8; }
  .bar { position: sticky; top: 0; background: #0e7490; color: #fff; padding: 8px; text-align: center; font-family: system-ui; margin-bottom: 8px; }
  .bar button { font: inherit; font-weight: 700; padding: 6px 16px; border-radius: 8px; border: 0; cursor: pointer; }
  @media print { .bar { display: none; } }
`

export function otaBillHtml({ mandi, buyer, date, lines }) {
  const blocks = otaBlocks(lines)
  const totalQ = lines.reduce((s, l) => s + n(l.qtl), 0)
  const totalBags = lines.reduce((s, l) => s + n(l.bags), 0)
  const totalCh = lines.reduce((s, l) => s + n(l.chungad), 0)
  const rows = blocks
    .map(
      (b) =>
        `<tr class="crop"><td colspan="6">${esc(String(b.crop).toUpperCase())}</td></tr>` +
        b.lines
          .map(
            (l) =>
              `<tr><td>${esc(l.ota ?? '-')}</td><td class="b">${esc(l.broker)}</td><td class="r">${kg(l.bags)}</td><td class="r">${kg(l.chungad)}</td><td class="r">${n(l.qtl).toFixed(2)}</td><td class="r">${rate(l.rate)}</td></tr>`,
          )
          .join('') +
        `<tr class="sub"><td></td><td class="l">एकूण ${esc(String(b.crop).toUpperCase())} (${b.lines.length}) · सरासरी भाव</td>
         <td class="r">${kg(b.bags)}</td><td class="r">${kg(b.chungad)}</td><td class="r">${b.qtl.toFixed(2)}</td><td class="r">${rate(Math.round(b.avg))}</td></tr>`,
    )
    .join('')
  return `<!doctype html><html><head><meta charset="utf-8"><title>Ota_Bill_${esc(date)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;700&display=swap" rel="stylesheet">
  <style>${STYLE}</style></head><body>
  <div class="bar"><button onclick="window.print()">Print / Save PDF</button></div>
  <div class="h1">${esc(mandi)}</div>
  <div class="h2">ओटा बिल / OTA BILL</div>
  <div class="info"><span>दिनांक / Date : ${esc(date)}</span><span>खरीदार : ${esc(buyer)}</span></div>
  <table>
    <thead><tr><th style="width:11%">ओटा नं.</th><th>दलाल / Broker</th><th class="r" style="width:9%">नग</th><th class="r" style="width:12%">चुंगड</th><th class="r" style="width:16%">एकूण वजन</th><th class="r" style="width:12%">भाव</th></tr></thead>
    <tbody>${rows}
      <tr class="grand"><td></td><td class="l">एकूण सर्व माल / Grand total (${lines.length})</td><td class="r">${kg(totalBags)}</td><td class="r">${kg(totalCh)}</td><td class="r">${totalQ.toFixed(2)}</td><td></td></tr>
    </tbody>
  </table>
  <script>document.fonts && document.fonts.ready.then(function(){ setTimeout(function(){ window.print() }, 300) })</script>
  </body></html>`
}

/** Opens the print window. Returns false if pop-ups are blocked. */
export function printOtaBill(data) {
  const w = window.open('', '_blank', 'width=800,height=900')
  if (!w) return false
  w.document.open()
  w.document.write(otaBillHtml(data))
  w.document.close()
  return true
}