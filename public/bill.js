// Home page: a small working billing counter. Everything is sample data and stays in the browser.
// Prices include GST, as on a shop label; the tax is worked out backwards from the price. Money is kept in paise.
function initBill(site) {
  const root = document.getElementById('billDemo'); if (!root) return;
  const ITEMS = [['Basmati rice, 5 kg', 64000, 5], ['Filter coffee, 500 g', 32000, 5], ['Notebook, pack of 6', 24000, 0], ['LED bulb, 9 W', 11000, 18], ['Steel water bottle', 45000, 5], ['Wireless mouse', 69900, 18]];
  const rs = (p) => '₹' + (p / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const qty = new Map([[0, 1], [3, 2]]); let paid = false;
  const sums = () => { let total = 0, tax = 0, count = 0; qty.forEach((n, i) => { const line = ITEMS[i][1] * n; total += line; count += n; tax += Math.round(line * ITEMS[i][2] / (100 + ITEMS[i][2])); }); const cgst = Math.round(tax / 2); return { total, count, cgst, sgst: tax - cgst, net: total - tax }; };
  root.innerHTML = `<div class="bill-shelf"><p class="bill-hint" id="billHint">Tap an item to add it</p><div class="bill-items" role="group" aria-labelledby="billHint">${ITEMS.map(([name, price, gst], i) => `<button type="button" data-add="${i}"><b>${name}</b><span>${rs(price)}</span><small>${gst ? 'GST ' + gst + '%' : 'No GST'}</small></button>`).join('')}</div></div>
    <div class="bill-paper"><div class="bill-top"><b>Sample Store</b><span id="billState"></span></div><ul id="billLines"></ul>
      <dl><div><dt>Before tax</dt><dd id="billNet"></dd></div><div><dt>CGST</dt><dd id="billC"></dd></div><div><dt>SGST</dt><dd id="billS"></dd></div><div class="bill-total"><dt>Total</dt><dd id="billTotal" aria-live="polite"></dd></div></dl>
      <div class="bill-acts"><button type="button" class="btn primary" id="billPay"></button><a class="btn wa" id="billWa" target="_blank" rel="noopener">Send on WhatsApp</a></div></div>`;
  const $ = (id) => document.getElementById(id);
  const draw = (fresh) => {
    const s = sums();
    $('billLines').innerHTML = qty.size ? [...qty].map(([i, n]) => `<li class="${i === fresh ? 'new' : ''}"><span>${ITEMS[i][0]}</span>${paid ? `<em>× ${n}</em>` : `<span class="bill-q"><button type="button" data-less="${i}" aria-label="One less ${ITEMS[i][0]}">−</button><em>${n}</em><button type="button" data-more="${i}" aria-label="One more ${ITEMS[i][0]}">+</button></span>`}<b>${rs(ITEMS[i][1] * n)}</b></li>`).join('') : '<li class="bill-empty">The bill is empty. Add an item to begin.</li>';
    $('billNet').textContent = rs(s.net); $('billC').textContent = rs(s.cgst); $('billS').textContent = rs(s.sgst); $('billTotal').textContent = rs(s.total);
    $('billState').textContent = paid ? 'Paid' : s.count + (s.count === 1 ? ' item' : ' items');
    $('billPay').textContent = paid ? 'Start a new bill' : 'Complete sale'; $('billPay').disabled = !s.count;
    root.classList.toggle('paid', paid);
    const wa = $('billWa'); wa.hidden = !paid;
    if (paid) wa.href = 'https://wa.me/?text=' + encodeURIComponent(['Sample Store (demo bill)', ...[...qty].map(([i, n]) => `${ITEMS[i][0]} × ${n}: ${rs(ITEMS[i][1] * n)}`), `CGST ${rs(s.cgst)}, SGST ${rs(s.sgst)}`, `Total: ${rs(s.total)}`, `Made with the ${site.company} demo`].join('\n'));
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (b.id === 'billPay') { if (paid) qty.clear(); paid = !paid; draw(); return; }
    const key = ['add', 'more', 'less'].find((k) => d[k] !== undefined); if (!key) return;
    if (paid) { paid = false; qty.clear(); }
    const i = +d[key], n = (qty.get(i) || 0) + (key === 'less' ? -1 : 1), fresh = !qty.has(i);
    if (n > 0) qty.set(i, Math.min(n, 99)); else qty.delete(i);
    draw(fresh ? i : -1);
    if (key !== 'add') (root.querySelector(`[data-${key}="${i}"]`) || root.querySelector(`[data-add="${i}"]`)).focus({ preventScroll: true });   // the line was redrawn: keep the keyboard where it was
  });
  draw();
}
