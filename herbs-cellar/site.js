/* Herbs & Cellar guest pages: the home page and the complete menu.
   Everything a guest does here goes through store.js, the same book the owner desk reads. */
(function () {
  'use strict';
  const S = window.HCStore, HC = window.HC, BASE = document.currentScript.src.replace(/site\.js.*$/, '');
  const $ = (s, el) => (el || document).querySelector(s), $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const box = st => ({ get(k, f) { try { const v = st.getItem(k); return v == null ? f : JSON.parse(v); } catch (e) { return f; } }, set(k, v) { try { st.setItem(k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { st.removeItem(k); } catch (e) {} } });
  const ls = box(localStorage), ss = box(sessionStorage);
  const when = r => S.niceDate(r.date) + ' at ' + S.niceTime(r.time);
  const guests = n => n + (n === 1 ? ' guest' : ' guests');
  const peso = n => '\u20b1' + Number(n).toLocaleString('en-PH');
  const SRC = { fb: 'Facebook', ig: 'Instagram', google: 'Google', qr: 'QR code', tiktok: 'TikTok' };
  const source = () => { const q = new URLSearchParams(location.search).get('src'); return q ? (SRC[q] || q).slice(0, 30) : 'Website'; };

  /* ---------- dishes saved for the visit: preferences, never an order ---------- */
  function saved() { const ok = S.publicMenu().filter(x => !x.soldOut).map(x => x.id); return ls.get('hc3:saved', []).filter(id => ok.includes(id)); }
  function toggleSave(id) { const cur = ls.get('hc3:saved', []); ls.set('hc3:saved', cur.includes(id) ? cur.filter(x => x !== id) : cur.concat(id)); paint(); }
  function photo(it, cls) {
    if (!it.photo && !it.img) return '';
    const w = it.w || 1200, src = it.photo || BASE + 'img/' + it.img + '-600.webp';
    const set = it.photo || w <= 600 ? '' : ' srcset="' + BASE + 'img/' + it.img + '-600.webp 600w, ' + BASE + 'img/' + it.img + '-' + w + '.webp ' + w + 'w" sizes="' + (cls === 'thumb' ? '104px' : '(max-width:860px) 100vw, 50vw') + '"';
    return '<img src="' + esc(src) + '"' + set + ' alt="' + esc(it.name) + '" loading="lazy" style="object-position:' + esc(it.pos) + '">';
  }
  function priceHtml(it) { return it.soldOut ? '<span class="soldout">Sold out today</span>' : '<span class="price' + (it.price == null ? ' ask' : '') + '">' + esc(S.priceText(it)) + '</span>'; }
  function saveBtn(it) {
    if (it.soldOut) return '';
    const on = saved().includes(it.id);
    return '<button class="save" type="button" data-save="' + esc(it.id) + '" aria-pressed="' + on + '">' + (on ? 'Saved for our visit' : 'Save for our visit') + '</button>';
  }

  function paintSignature() {
    const el = $('#signature'); if (!el) return;
    const list = S.publicMenu().filter(x => x.signature).slice(0, 6);
    el.innerHTML = list.map(it => '<article class="dish">' + photo(it) + '<h3>' + esc(it.name) + '</h3>' + (it.desc ? '<p>' + esc(it.desc) + '</p>' : '') + '<div class="row">' + priceHtml(it) + saveBtn(it) + '</div></article>').join('');
    const n = saved().length;
    $('#savedCount').innerHTML = n ? n + (n === 1 ? ' dish' : ' dishes') + ' saved. <a class="text-link" href="#reserve">Add to a table request</a>' : '';
  }

  /* ---------- complete menu page ---------- */
  function paintMenu() {
    const el = $('#menuBody'); if (!el) return;
    const list = S.publicMenu();
    const cats = HC.cats.map(c => ({ id: c[0], name: c[1], items: list.filter(x => x.cat === c[0]) })).filter(c => c.items.length);
    $('#catnav').innerHTML = cats.map(c => '<a href="#cat-' + c.id + '">' + esc(c.name) + '</a>').join('');
    el.innerHTML = cats.length ? cats.map(c => '<section class="cat" id="cat-' + c.id + '" aria-labelledby="h-' + c.id + '" style="padding-bottom:0"><h2 id="h-' + c.id + '">' + esc(c.name) + '</h2><div class="items">' +
      c.items.map(it => '<article class="item' + (it.photo || it.img ? '' : ' noimg') + (it.soldOut ? ' out' : '') + '">' + photo(it, 'thumb') + '<div><div class="line"><h3>' + esc(it.name) + '</h3>' + priceHtml(it) + '</div>' +
        (it.desc ? '<p>' + esc(it.desc) + '</p>' : '') + (it.serves || it.diet.length ? '<p class="meta">' + esc([it.serves].concat(it.diet).filter(Boolean).join(', ')) + '</p>' : '') + saveBtn(it) + '</div></article>').join('') + '</div></section>').join('')
      : '<p class="empty">The menu is being updated. Please call ' + esc(HC.phoneNice) + '.</p>';
    const n = saved().length, tray = $('#tray');
    tray.hidden = !n; if (n) $('#trayText').textContent = n + (n === 1 ? ' dish' : ' dishes') + ' saved for your visit. Preferences only, not an order.';
    if ('IntersectionObserver' in window && !paintMenu.io) {
      paintMenu.io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) $$('#catnav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-30% 0px -60% 0px' });
    }
    if (paintMenu.io) { paintMenu.io.disconnect(); $$('.cat').forEach(c => paintMenu.io.observe(c)); }
  }

  /* ---------- hours, notice, visit ---------- */
  function paintFacts() {
    const st = S.settings(), o = S.openState(st), el = $('#openState');
    if (el) el.textContent = st.hoursConfirmed ? o.text : '';
    const n = $('#notice'); if (n) { n.hidden = !(st.notice && st.notice.on && st.notice.text); $('#noticeText').textContent = st.notice ? st.notice.text : ''; }
    const h = $('#hours'); if (!h) return;
    const today = S.manila().dow, names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    h.innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => '<tr' + (d === today ? ' class="today"' : '') + '><td>' + names[d] + '</td><td>' + (st.hours[d] ? S.niceTime(st.hours[d][0]) + ' to ' + S.niceTime(st.hours[d][1]) : 'Closed') + '</td></tr>').join('');
    const soon = (st.closures || []).filter(c => c.date >= S.today()).sort((a, b) => a.date < b.date ? -1 : 1).slice(0, 4);
    $('#hoursNote').textContent = (st.hoursConfirmed ? '' : 'As listed on Google. ') + (soon.length ? 'Closed on ' + soon.map(c => S.niceDate(c.date, true) + (c.note ? ' (' + c.note + ')' : '')).join(', ') + '.' : '');
    $('#address').textContent = HC.address; $('#mapLink').href = HC.maps;
    $('#rating').innerHTML = 'Rated ' + HC.google.rating + ' from ' + HC.google.count + ' reviews on Google, as checked on ' + esc(HC.google.checked) + '. <a class="text-link" href="' + esc(HC.maps) + '" target="_blank" rel="noopener">Read the reviews</a>';
  }

  /* ---------- wine: style suggestions, never a bottle promise ---------- */
  let wineMode = 'dish';
  function paintWine() {
    const pick = $('#pairPick'); if (!pick) return;
    const keep = pick.value;
    if (wineMode === 'dish') { const d = S.publicMenu().filter(x => HC.pair[x.id]); pick.innerHTML = d.map(x => '<option value="' + esc(x.id) + '">' + esc(x.name) + '</option>').join(''); $('#pairLabel').textContent = 'I am having'; }
    else { pick.innerHTML = Object.keys(HC.styles).map(k => '<option value="' + k + '">' + esc(HC.styles[k].name) + '</option>').join(''); $('#pairLabel').textContent = 'I feel like'; }
    if ([...pick.options].some(o => o.value === keep)) pick.value = keep;
    $$('.tabs button').forEach(b => { const on = b.dataset.mode === wineMode; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    $('#pairPanel').setAttribute('aria-labelledby', 'tab-' + wineMode);
    const panel = $('#pairPanel'); if (!pick.value) { panel.innerHTML = ''; return; }
    let st, head, why, ask;
    if (wineMode === 'dish') { const it = S.item(pick.value), p = HC.pair[pick.value]; st = HC.styles[p[0]]; head = 'With the ' + it.name; why = p[1]; ask = st.name + ', with the ' + it.name; }
    else { st = HC.styles[pick.value]; head = 'Usually good with'; why = st.with; ask = st.name; }
    const on = ss.get('hc3:pairing', '') === ask;
    panel.innerHTML = '<p class="for">' + esc(head) + '</p><h3>' + esc(st.name) + '</h3><p class="grapes">' + esc(st.grapes) + '</p><p class="why">' + esc(why) + '</p>' +
      '<button class="btn ' + (on ? 'line' : 'gold') + '" type="button" data-ask="' + esc(ask) + '">' + (on ? 'Remove from my request' : 'Ask about this pairing') + '</button>' +
      (on ? '<p class="said">Added to your table request as a question. <a class="text-link" href="#reserve">Go to the request</a></p>' : '') +
      '<p class="small">A general style suggestion. The cellar team will tell you which bottles are open and what they cost.</p>';
  }

  /* ---------- request forms: fill in, review ("prepared"), send, received ---------- */
  function setupFlow(form) {
    const kind = form.dataset.kind, key = 'hc3:draft-' + kind, f = form.elements, room = kind === 'private' ? 'cellar' : 'garden';
    const view = n => $$('[data-view]', form).forEach(v => v.hidden = v.dataset.view !== n);
    const word = kind === 'private' ? 'inquiry' : 'request';
    let submitKey = null;

    function fillTimes(want) {
      const d = f.date.value, slots = S.validDate(d) ? S.slots(d) : [], c = S.validDate(d) ? S.closure(d) : null, read = $('[data-readout=date]', form);
      read.textContent = !S.validDate(d) ? '' : c ? 'Closed on ' + S.niceDate(d) + (c.note ? ': ' + c.note : '') + '.' : S.niceDate(d);
      f.time.innerHTML = slots.length ? '<option value="">Choose a time</option>' + slots.map(t => '<option value="' + t + '">' + S.niceTime(t) + '</option>').join('') : '<option value="">No times on this day</option>';
      f.time.disabled = !slots.length; if (want && slots.includes(want)) f.time.value = want;
    }
    function firstOpenDay() { let d = S.today(); for (let i = 0; i < 60; i++, d = S.addDays(d, 1)) if (S.slots(d).length) return d; return S.today(); }
    function collect() {
      const reqs = $$('[name=requirements]:checked', form).map(x => x.value), b = f.budget ? f.budget.value : null;
      return {
        kind, room, party: f.party.value === '' ? NaN : Number(f.party.value), date: f.date.value, time: f.time.value, name: f.name.value, phone: f.phone.value, notes: f.notes.value,
        seating: f.seating ? f.seating.value : '', occasion: f.occasion ? f.occasion.value : '', leaveBy: f.leaveBy ? f.leaveBy.value : '', requirements: reqs,
        budget: b ? (b === 'help' ? { mode: 'help' } : { mode: 'range', perHead: Number(b) }) : null,
        saved: kind === 'table' ? saved() : [], pairing: kind === 'table' ? ss.get('hc3:pairing', '') : '', source: source()
      };
    }
    function remember() { const o = {}; ['party', 'date', 'time', 'name', 'phone', 'notes', 'seating', 'occasion', 'leaveBy', 'budget'].forEach(k => { if (f[k]) o[k] = f[k].value; }); o.requirements = $$('[name=requirements]:checked', form).map(x => x.value); ss.set(key, o); }
    function restore() {
      const o = ss.get(key, {});
      ['party', 'name', 'phone', 'notes', 'seating', 'occasion', 'leaveBy', 'budget'].forEach(k => { if (f[k] && o[k] != null && o[k] !== '') f[k].value = o[k]; });
      $$('[name=requirements]', form).forEach(x => x.checked = (o.requirements || []).includes(x.value));
      f.date.min = S.today(); f.date.max = S.addDays(S.today(), 180);
      f.date.value = o.date && o.date >= S.today() ? o.date : firstOpenDay(); fillTimes(o.time);
    }
    function showErrors(errs) {
      let first = null;
      $$('[data-err]', form).forEach(p => { const k = p.dataset.err, msg = errs[k]; p.hidden = !msg; p.textContent = msg || ''; const inp = f[k]; if (inp && inp.setAttribute) { inp.setAttribute('aria-invalid', msg ? 'true' : 'false'); if (msg && !first) first = inp; } });
      if (first) { const st = first.closest('[data-step]'); if (st && st.hidden) step(st.dataset.step); first.focus(); }
      return !first;
    }
    function step(n) { $$('[data-step]', form).forEach(s => s.hidden = s.dataset.step !== String(n)); }
    function budgetLine() {
      const el = $('#budgetLine'); if (!el || kind !== 'private') return;
      const b = f.budget.value, n = Number(f.party.value);
      el.textContent = b === 'help' ? 'No budget yet. The restaurant will suggest options for your group.' : n >= 1 ? 'Your proposed budget: about ' + peso(Number(b) * n) + ' for ' + guests(n) + '. This is your own figure to help the restaurant plan. It is not a quote.' : '';
    }
    function lines(i) {
      const out = [['When', S.niceDate(i.date) + ' at ' + S.niceTime(i.time)], ['Guests', String(i.party)], ['Room', S.settings().rooms[i.room].label], ['Name', i.name], ['Mobile', S.cleanPhone(i.phone)]];
      if (i.occasion && kind === 'private') out.push(['Occasion', i.occasion]);
      if (i.budget) out.push(['Your budget', i.budget.mode === 'help' ? 'Help me decide' : 'About ' + peso(i.budget.perHead) + ' per guest (' + peso(i.budget.perHead * i.party) + ' in all). Not a quote.']);
      if (i.seating) out.push(['Seating', i.seating]);
      if (i.leaveBy) out.push(['Leave by', S.niceTime(i.leaveBy) + ' (a timing request)']);
      if (i.saved.length) out.push(['Saved dishes', i.saved.map(id => S.item(id).name).join(', ') + ' (preferences, not an order)']);
      if (i.pairing) out.push(['Wine question', i.pairing]);
      if (i.requirements.length) out.push(['To discuss', i.requirements.join('; ')]);
      if (i.notes.trim()) out.push(['Notes', i.notes.trim()]);
      return '<dl class="summary">' + out.map(l => '<dt>' + esc(l[0]) + '</dt><dd>' + esc(l[1]) + '</dd>').join('') + '</dl>';
    }

    restore(); budgetLine(); showErrors({});
    form.addEventListener('input', () => { remember(); budgetLine(); });
    form.addEventListener('change', e => { if (e.target === f.date) fillTimes(f.time.value); remember(); budgetLine(); });
    form.addEventListener('click', e => {
      const sb = e.target.closest('[data-step-by]'), go = e.target.closest('[data-go]');
      if (sb) { const inp = sb.parentNode.querySelector('input'); inp.value = Math.min(200, Math.max(1, (Number(inp.value) || 0) + Number(sb.dataset.stepBy))); remember(); budgetLine(); }
      if (go) {
        if (go.dataset.go === '2') {
          const i = collect(), all = S.validate(i), errs = {}; ['party', 'date', 'time'].forEach(k => { if (all[k]) errs[k] = all[k]; });
          if (!showErrors(errs)) return;
          $('[data-recap]', form).textContent = i.occasion + ' for ' + guests(i.party) + ' on ' + S.niceDate(i.date) + ' at ' + S.niceTime(i.time) + '. ' + (i.budget.mode === 'help' ? 'Budget: help me decide.' : 'Your budget: about ' + peso(i.budget.perHead) + ' per guest.');
          step(2); f.name.focus();
        } else step(1);
      }
      if (e.target.closest('[data-edit]')) { submitKey = null; view('form'); }
      if (e.target.closest('[data-again]')) { const keep = { name: f.name.value, phone: f.phone.value }; form.reset(); ss.set(key, keep); restore(); step(1); budgetLine(); paint(); view('form'); }
      const send = e.target.closest('[data-send]');
      if (send && !send.disabled) {
        send.disabled = true; send.textContent = 'Sending';
        const i = collect(), r = S.createRequest(Object.assign(i, { submitKey }));
        if (!r.ok && r.errors) { view('form'); showErrors(r.errors); return; }
        if (!r.ok) { send.disabled = false; send.textContent = 'Try again'; const fail = $('[data-fail]', form); fail.hidden = false; fail.focus(); return; }
        const res = r.reservation; ls.set('hc3:mine', ls.get('hc3:mine', []).filter(x => x !== res.ref).concat(res.ref));
        ss.del(key); if (kind === 'table') { ls.set('hc3:saved', []); ss.del('hc3:pairing'); }
        const v = $('[data-view=received]', form);
        v.innerHTML = '<p><span class="state pending">Request received</span></p><h3 tabindex="-1" style="margin-top:12px">Your reference is ' + esc(res.ref) + '</h3>' +
          '<dl class="summary"><dt>When</dt><dd>' + esc(when(res)) + '</dd><dt>Guests</dt><dd>' + res.party + '</dd><dt>Room</dt><dd>' + esc(S.settings().rooms[res.room].label) + '</dd><dt>Status</dt><dd>' + S.STATUS[res.status] + '</dd></dl>' +
          '<p class="boxed"><strong>What happens next</strong>The restaurant reviews your ' + word + ', then confirms it, proposes another time or declines it. The latest status is shown under Your requests' + (kind === 'private' ? ', in the table request section below' : ', below') + '.</p>' +
          '<p class="boxed"><strong>To change or cancel</strong>Call ' + esc(HC.phoneNice) + ' and give your reference, or cancel it under Your requests.</p>' +
          '<p class="boxed alert"><strong>This is a sample site</strong>Your ' + word + ' was saved in this browser only. The restaurant has not been contacted. To book for real today, call ' + esc(HC.phoneNice) + '.</p>' +
          '<div class="actions"><button class="btn line" type="button" data-again>Make another request</button></div>';
        view('received'); $('h3', v).focus(); paint();
      }
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const i = collect(); if (!showErrors(S.validate(i))) return;
      submitKey = kind + ':' + Date.now() + ':' + Math.random().toString(36).slice(2);
      const v = $('[data-view=prepared]', form);
      v.innerHTML = '<p><span class="state prepared">Request prepared</span></p><h3 tabindex="-1" style="margin-top:12px">Check the details, then send.</h3><p class="small" style="margin-top:6px">Nothing has been sent yet.</p>' + lines(i) +
        '<p class="boxed alert" data-fail tabindex="-1" hidden><strong>Your ' + word + ' was not saved</strong>Nothing was sent. Please try again, or call ' + esc(HC.phoneNice) + '.</p>' +
        '<div class="actions"><button class="btn forest" type="button" data-send>Send ' + word + '</button><button class="btn line" type="button" data-edit>Edit details</button></div>';
      view('prepared'); $('h3', v).focus();
    });
    return { refresh() { if (!$('[data-view=form]', form).hidden) { fillTimes(f.time.value); } } };
  }

  /* ---------- your requests: the latest status, straight from the book ---------- */
  const TEXT = {
    pending: 'The restaurant has not answered yet.', confirmed: 'The restaurant has confirmed this.', declined: 'The restaurant could not take this request. Call to ask about another day.',
    cancelled: 'This request was cancelled.', seated: 'You are at the table. Enjoy.', completed: 'Thank you for dining with us.', noshow: 'This reservation was marked as missed. Call us if that is not right.'
  };
  let arming = null;
  function paintMine() {
    const el = $('#mine'); if (!el) return;
    const mine = ls.get('hc3:mine', []).map(ref => S.get(ref)).filter(Boolean).reverse();
    el.innerHTML = !mine.length ? '' : '<h3>Your requests</h3><p class="small">Saved in this browser, as part of the sample.</p>' + mine.map(r => {
      const open = ['pending', 'confirmed', 'alternative'].includes(r.status), yes = S.agreed(r), no = r.requests.filter(q => q.decision === 'declined');
      return '<article class="ticket"><div class="head"><span class="ref">' + esc(r.ref) + '</span><span class="state ' + r.status + '">' + S.STATUS[r.status] + '</span></div>' +
        '<p class="when">' + esc(when(r)) + '</p><p>' + guests(r.party) + ', ' + esc(S.settings().rooms[r.room].label) + '</p>' +
        (r.status === 'alternative' ? '<p>The restaurant cannot do that time. It proposes <b>' + esc(S.niceDate(r.alt.date) + ' at ' + S.niceTime(r.alt.time)) + '</b> instead.</p>' : '<p>' + TEXT[r.status] + '</p>') +
        (yes.length && r.status === 'confirmed' ? '<p>Agreed by the restaurant:</p><ul>' + yes.map(q => '<li>' + esc(S.agreedText(q)) + '</li>').join('') + '</ul>' : '') +
        (no.length && r.status === 'confirmed' ? '<p>Not possible this time:</p><ul>' + no.map(q => '<li>' + esc(q.text) + '</li>').join('') + '</ul>' : '') +
        '<div class="actions">' + (r.status === 'alternative' ? '<button class="btn forest sm" type="button" data-accept="' + r.ref + '">Accept this time</button>' : '') +
        (open ? '<button class="btn line sm" type="button" data-cancel="' + r.ref + '">' + (arming === r.ref ? 'Tap again to cancel' : 'Cancel this request') + '</button>' : '<button class="btn line sm" type="button" data-forget="' + r.ref + '">Remove from this list</button>') + '</div></article>';
    }).join('');
  }

  let flows = [];
  function paint() { paintSignature(); paintMenu(); paintFacts(); paintWine(); paintSavedLine(); paintMine(); }
  function paintSavedLine() {
    const el = $('#savedLine'); if (!el) return;
    const ids = saved(), ask = ss.get('hc3:pairing', '');
    el.hidden = !ids.length && !ask;
    el.innerHTML = 'Travelling with this request as preferences, not an order:<ul>' + ids.map(id => '<li>' + esc(S.item(id).name) + '<button type="button" data-save="' + esc(id) + '" aria-label="Remove ' + esc(S.item(id).name) + '">&times;</button></li>').join('') +
      (ask ? '<li>Wine question: ' + esc(ask) + '<button type="button" data-ask="' + esc(ask) + '" aria-label="Remove the wine question">&times;</button></li>' : '') + '</ul>';
  }

  document.addEventListener('click', e => {
    const sv = e.target.closest('[data-save]'), ask = e.target.closest('[data-ask]'), tab = e.target.closest('.tabs button');
    if (sv) toggleSave(sv.dataset.save);
    if (ask) { const cur = ss.get('hc3:pairing', ''); if (cur === ask.dataset.ask) ss.del('hc3:pairing'); else ss.set('hc3:pairing', ask.dataset.ask); paintWine(); paintSavedLine(); }
    if (tab) { wineMode = tab.dataset.mode; paintWine(); tab.focus(); }
    const acc = e.target.closest('[data-accept]'), can = e.target.closest('[data-cancel]'), fg = e.target.closest('[data-forget]');
    if (acc) { const r = S.acceptAlternative(acc.dataset.accept, { by: 'guest' }); if (!r.ok) alert('That time has just been taken. Please call ' + HC.phoneNice + '.'); paintMine(); }
    if (can) { if (arming === can.dataset.cancel) { S.setStatus(arming, 'cancelled', { by: 'guest', note: 'Cancelled by the guest on the website' }); arming = null; } else arming = can.dataset.cancel; paintMine(); }
    if (fg) { ls.set('hc3:mine', ls.get('hc3:mine', []).filter(x => x !== fg.dataset.forget)); paintMine(); }
  });
  document.addEventListener('keydown', e => { const t = e.target.closest && e.target.closest('.tabs button'); if (t && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { wineMode = wineMode === 'dish' ? 'style' : 'dish'; paintWine(); $('.tabs button[aria-selected=true]').focus(); } });
  const pick = $('#pairPick'); if (pick) pick.addEventListener('change', paintWine);

  flows = $$('form.flow').map(setupFlow);
  paint();
  S.subscribe(() => { paint(); flows.forEach(f => f.refresh()); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { paint(); flows.forEach(f => f.refresh()); } });
})();
