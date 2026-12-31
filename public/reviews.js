// Customer reviews: the list, the filter and the "write a review" form.
// Reviews are stored in Supabase (site.reviews_api in data/site.json holds the address and the public key). Only approved ones can be read.
// Nothing here is sample text: with no reviews, the page says so.
(function () {
  const AREAS = { software: 'Software', ai: 'AI', hardware: 'Hardware and IT' };
  const areaOf = (r) => (AREAS[r.topic] ? r.topic : 'software');
  const STAR = 'M12 2.6l2.9 5.9 6.5.95-4.7 4.58 1.1 6.47L12 17.45 6.2 20.5l1.1-6.47L2.6 9.45l6.5-.95z';
  const star = (on) => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${on ? 'on' : ''}"><path d="${STAR}"/></svg>`;
  const stars = (n) => `<span class="rv-stars" role="img" aria-label="${n} out of 5 stars">${[1, 2, 3, 4, 5].map((i) => star(i <= n)).join('')}</span>`;
  const topicName = (topic, products) => AREAS[topic] || (products.find((p) => p.slug === topic) || {}).name || 'Software';
  const month = (d) => { const t = new Date(d); return isNaN(t) ? '' : t.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }); };
  const cardHTML = (r, products) => { const p = products.find((x) => x.slug === r.topic);
    return `<figure class="rv-card">${stars(r.rating)}<blockquote>${esc(r.text)}</blockquote>
      <figcaption><b>${esc(r.name)}</b>${r.business ? `<span>${esc(r.business)}</span>` : ''}<small>${p ? `<a href="/products/${esc(p.slug)}">${esc(p.name)}</a>` : esc(topicName(r.topic, products))}${month(r.date) ? ` · ${month(r.date)}` : ''}</small></figcaption></figure>`; };
  const pickHTML = (name, value) => `<div class="rv-pick">${[1, 2, 3, 4, 5].map((n) => `<label title="${n} of 5"><input type="radio" name="${name}" value="${n}" ${n === value ? 'checked' : ''}><span class="sr">${n} star${n > 1 ? 's' : ''}</span>${star(true)}</label>`).join('')}</div>`;

  // approved reviews: the ones in Supabase, plus any added by hand in data/reviews.json. If Supabase cannot be reached the page still works.
  let loading;
  window.loadReviews = () => loading || (loading = (async () => {
    const { reviews = [], site } = await catalog(), api = site.reviews_api; if (!api) return reviews;
    try {
      const r = await fetch(api.url + '?select=id,rating,topic,name,business,text,created_at&approved=is.true&order=created_at.desc&limit=200', { headers: { apikey: api.key }, signal: AbortSignal.timeout(6000) });
      if (!r.ok) throw new Error(r.status); return [...(await r.json()).map((x) => ({ ...x, date: x.created_at })), ...reviews];
    } catch { return reviews; }
  })());

  // ---------- home page section ----------
  window.initReviews = async function () {
    const box = document.getElementById('reviewList'); if (!box) return;
    const { products } = await catalog(), reviews = await loadReviews(), filter = document.getElementById('reviewFilter'), summary = document.getElementById('reviewSummary');
    const invite = document.getElementById('reviewInvite');
    invite.innerHTML = `<h3>${reviews.length ? 'Using something from us?' : 'Be the first to review us.'}</h3><p>${reviews.length ? 'Tell other owners how it is going.' : 'We only publish words from real customers.'}</p><fieldset><legend>How is it going so far?</legend>${pickHTML('rv-quick', 0)}</fieldset><button type="button" class="btn primary" data-review="">Write a review</button> <button type="button" class="btn" data-share-review>Share review link</button><span class="rv-shared" role="status"></span>`;
    invite.addEventListener('change', (e) => openReview({ rating: +e.target.value }));
    // under three reviews the invitation is one slim strip, and there is no average yet
    const sec = document.getElementById('reviews'); sec.classList.toggle('rv-none', !reviews.length); sec.classList.toggle('rv-few', reviews.length < 3);
    if (!reviews.length) { box.hidden = filter.hidden = true; return; }
    const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
    if (reviews.length >= 3) summary.innerHTML = `<b>${avg.toFixed(1)}</b><span>${stars(Math.round(avg))}<small>from ${reviews.length} customer review${reviews.length > 1 ? 's' : ''}</small></span>`;
    const areas = Object.keys(AREAS).filter((a) => reviews.some((r) => areaOf(r) === a)); let cur = 'all';
    const draw = () => {
      filter.innerHTML = [['all', 'All'], ...areas.map((a) => [a, AREAS[a]])].map(([k, t]) => `<button type="button" class="chipbtn ${k === cur ? 'on' : ''}" data-k="${k}" aria-pressed="${k === cur}">${t}</button>`).join('');
      box.innerHTML = reviews.filter((r) => cur === 'all' || areaOf(r) === cur).map((r) => cardHTML(r, products)).join('');
    };
    filter.hidden = areas.length < 2;
    filter.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; cur = b.dataset.k; draw(); filter.querySelector('.on').focus(); }); draw();
  };
  // ---------- product pages: only when that product has reviews ----------
  window.productReviews = (p, reviews, products) => { const own = (reviews || []).filter((r) => r.topic === p.slug); if (!own.length) return '';
    return `<section class="s"><div class="wrap"><div class="section-heading"><h2>What customers say about ${esc(p.name)}</h2><button type="button" class="btn" data-review="${esc(p.slug)}">Write a review</button></div><div class="rv-list">${own.map((r) => cardHTML(r, products)).join('')}</div></div></section>`; };

  // ---------- the form ----------
  async function openReview({ topic = '', rating = 0, into = null } = {}) {
    if (document.querySelector('.rv-dialog')) return;
    const { products, site } = await catalog(), api = site.reviews_api, local = !api && !window.SEYON_STATIC, askContact = local || !!api, d = document.createElement(into ? 'div' : 'dialog'); d.className = into ? 'rv-dialog rv-inline' : 'rv-dialog'; d.setAttribute('aria-labelledby', 'rv-t');
    const opt = (v, t) => `<option value="${esc(v)}" ${v === topic ? 'selected' : ''}>${esc(t)}</option>`;
    d.innerHTML = `<div class="eq-card"><button class="eq-x" type="button" aria-label="Close">✕</button><h3 id="rv-t">Write a review</h3><p class="eq-sub">We read every review and check it is from a customer before it goes on the site.</p>
      <form novalidate><fieldset><legend>Your rating</legend>${pickHTML('rating', rating)}</fieldset>
      <label for="rv-p">What did you use?</label><select id="rv-p" name="topic"><option value="">Choose one</option><optgroup label="Software">${products.map((p) => opt(p.slug, p.name)).join('')}</optgroup><optgroup label="Other work">${opt('ai', 'AI help')}${opt('hardware', 'Hardware, repair and IT services')}</optgroup></select>
      <label for="rv-m">Your review</label><textarea id="rv-m" name="text" maxlength="800" placeholder="What changed in your day-to-day work? What could be better?"></textarea>
      <div class="rv-two"><div><label for="rv-n">Your name</label><input id="rv-n" name="name" maxlength="80" autocomplete="name">
      </div><div><label for="rv-b">Business, town (optional)</label><input id="rv-b" name="business" maxlength="120" autocomplete="organization"></div></div>
      ${askContact ? '<label for="rv-c">Phone or email, so we can check it is you (never published)</label><input id="rv-c" name="contact" maxlength="200">' : ''}
      <label class="eq-consent"><input type="checkbox" name="consent"> You may publish my name, business, rating and review on this website.</label>
      <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><div class="eq-msg" role="status" aria-live="polite"></div>
      <div class="eq-actions"><button class="btn primary" type="submit">Send review</button></div></form></div>`;
    if (into) { into.append(d); d.close = () => { location.href = '/'; }; } else { document.body.appendChild(d); d.showModal(); document.body.style.overflow = 'hidden'; }
    const form = d.querySelector('form'), msg = d.querySelector('.eq-msg');
    d.addEventListener('close', () => { document.body.style.overflow = ''; d.remove(); document.querySelectorAll('[name=rv-quick]').forEach((i) => { i.checked = false; }); });
    d.addEventListener('mousedown', (e) => { if (e.target === d) d.close(); });
    d.addEventListener('click', (e) => { if (e.target.closest('.eq-x, [data-done]')) d.close(); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(form)); for (const k in f) f[k] = String(f[k]).trim();
      const bad = (t, field) => { msg.className = 'eq-msg err'; msg.textContent = t; const el = field && form.querySelector(`[name=${field}]`); if (el) el.focus(); };
      if (!f.rating) return bad('Please choose a star rating.', 'rating'); if (!f.topic) return bad('Please choose what you used.', 'topic');
      if (f.text.length < 15) return bad('Please write a sentence or two.', 'text'); if (!f.name) return bad('Please enter your name.', 'name');
      if (askContact && f.contact.length < 6) return bad('Please add a phone number or email so we can check it is you.', 'contact'); if (!f.consent) return bad('Please tick the box so we may publish your review.', 'consent');
      const btn = form.querySelector('[type=submit]'); btn.disabled = true; msg.className = 'eq-msg'; msg.textContent = 'Sending…';
      try {
        let wa = '';
        if (api) {
          if (f.website) throw new Error('Please try again.');
          const r = await fetch(api.url, { method: 'POST', headers: { apikey: api.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ rating: +f.rating, topic: f.topic, name: f.name, business: f.business, text: f.text, contact: f.contact, consent: true }) }).catch(() => null);
          if (!r || !r.ok) { const j = r && await r.json().catch(() => null); throw new Error(j && j.code === 'P0001' ? j.message : 'Could not send right now. Please try again, or send it to us on WhatsApp.'); }
        } else if (local) { const r = await fetch('/api/review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, rating: +f.rating, consent: true }) }), j = await r.json(); if (!r.ok) throw new Error(j.error || 'Something went wrong.'); }
        else {
          if (f.website) throw new Error('Please try again.');
          const lines = [`Customer review - ${topicName(f.topic, products)}`, `Rating: ${f.rating}/5`, `Name: ${f.name}`, f.business ? `Business: ${f.business}` : '', `Review: ${f.text}`, 'You may publish this review with my name and business.'].filter(Boolean);
          if (site.form_endpoint) { const r = await fetch(site.form_endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...f, type: 'review', _subject: lines[0] }) }); if (!r.ok) throw new Error('Could not send right now. Please use WhatsApp or call us.'); }
          else wa = waLink(site, lines.join('\n'));
        }
        d.querySelector('.eq-card').innerHTML = `<button class="eq-x" type="button" aria-label="Close">✕</button><div class="eq-done"><div class="tick">✓</div><h3 id="rv-t">${wa ? 'One last step' : 'Thank you!'}</h3><p>${wa ? 'Tap the button to send your review to our team on WhatsApp. It is already written out for you.' : 'We have your review. It will appear on the site once we have checked it.'}</p><div class="eq-actions">${wa ? `<a class="btn wa" href="${esc(wa)}" target="_blank" rel="noopener">💬 Send on WhatsApp</a>` : ''}<button class="btn ${wa ? '' : 'primary'}" type="button" data-done>${wa ? 'Close' : 'Done'}</button></div></div>`;
        (d.querySelector('.wa') || d.querySelector('[data-done]')).focus();
      } catch (err) { btn.disabled = false; bad(err.message); }
    });
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-review]'); if (b) openReview({ topic: b.dataset.review }); });
  // share the review page: the phone's own share sheet, or copy the link
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-share-review]'); if (!b) return; const url = location.origin + '/review', note = b.parentElement.querySelector('.rv-shared');
    try { if (navigator.share && matchMedia('(hover: none)').matches) await navigator.share({ title: 'Review Zillion Software', url }); else { await navigator.clipboard.writeText(url); note.textContent = 'Link copied: ' + url; } } catch (err) { if (err.name !== 'AbortError') note.textContent = url; }
  });
  window.openReview = openReview;
})();
