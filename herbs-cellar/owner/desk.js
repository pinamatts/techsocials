/* Herbs & Cellar owner desk. Reads and writes the same sample book as the guest site (store.js).
   SAMPLE MODE: there is no sign-in and nothing leaves this browser. Deciding a reservation never
   contacts the guest. Messages are prepared here and sent by staff from their own phone. */
(function () {
  'use strict';
  const S = window.HCStore, HC = window.HC;
  const $ = (s, el) => (el || document).querySelector(s), $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const guests = n => n + (n === 1 ? ' guest' : ' guests');
  const peso = n => '\u20b1' + Number(n).toLocaleString('en-PH');
  const view = $('#view'), drawer = $('#drawer'), sheet = $('#sheet');
  const VIEWS = ['today', 'reservations', 'private', 'menu', 'settings'];
  const ui = { view: 'today', q: '', fDate: 'upcoming', fRoom: 'all', fStatus: 'all', mq: '', mState: 'live', ref: null, alt: false, msg: null, armed: null, edit: null };
  const roomName = r => S.settings().rooms[r].label;
  const byWhen = (a, b) => (a.date + a.time < b.date + b.time ? -1 : a.date + a.time > b.date + b.time ? 1 : 0);

  /* ---------- small pieces ---------- */
  let toastTimer;
  function toast(text, undo) {
    const t = $('#toast'); clearTimeout(toastTimer);
    t.innerHTML = '<span>' + esc(text) + '</span>' + (undo ? '<button type="button" data-act="' + undo.act + '" data-ref="' + esc(undo.ref || '') + '">Undo</button>' : '');
    t.hidden = false; toastTimer = setTimeout(() => { t.hidden = true; }, 7000);
  }
  function fail(r) {
    if (r.storage) return 'This browser could not save the change. Nothing was changed.';
    if (r.conflicts) return r.conflicts.map(c => c.text).join(' ');
    return r.error || 'That did not work. Nothing was changed.';
  }
  const TOLD = { none: ['Guest not told yet', 'warn'], prepared: ['Message prepared, not marked sent', 'warn'], 'marked-sent': ['Staff marked the guest as told', 'ok'] };
  function needsTelling(r) { return ['confirmed', 'alternative', 'declined', 'cancelled'].includes(r.status) && r.source === 'Website' && S.told(r) !== 'marked-sent'; }
  function lateBy(r) { const n = S.manila(); return r.date === n.date && r.status === 'confirmed' ? n.minutes - S.toMin(r.time) : -1; }

  function row(r, o) {
    o = o || {}; const n = S.manila(), late = lateBy(r), open = r.requests.filter(q => q.decision == null).length;
    const tags = ['<span class="tag ' + r.status + '">' + S.STATUS[r.status] + '</span>'];
    if (r.status === 'alternative' && r.alt) tags.push('<span class="tag">Offered ' + esc(S.niceDate(r.alt.date, true) + ', ' + S.niceTime(r.alt.time)) + '</span>');
    if (late >= 15) tags.push('<span class="tag bad">Late by ' + late + ' min</span>');
    if (needsTelling(r)) tags.push('<span class="tag warn">' + TOLD[S.told(r)][0] + '</span>');
    if (open && ['pending', 'confirmed', 'alternative'].includes(r.status)) tags.push('<span class="tag">' + open + (open === 1 ? ' request' : ' requests') + ' to answer</span>');
    if (r.sample) tags.push('<span class="tag sample">Sample</span>');
    const quick = { pending: ['Review', 'open'], confirmed: r.date === n.date ? ['Seat', 'seat'] : null, seated: ['Complete', 'complete'] }[r.status];
    return '<div class="row' + (r.status === 'pending' && r.date <= n.date ? ' urgent' : '') + (late >= 15 ? ' late' : '') + '">' +
      '<div class="when">' + esc(S.niceTime(r.time)) + (o.day ? '<small>' + (r.date === n.date ? 'Today' : esc(S.niceDate(r.date, true))) + '</small>' : '') + '</div>' +
      '<div><button class="open" type="button" data-open="' + r.ref + '">' + esc(r.name) + '</button>' +
      '<div class="meta">' + guests(r.party) + ', ' + esc(r.room === 'cellar' ? 'Cellar room' : 'Garden') + ', ' + esc(r.ref) + (r.source !== 'Website' ? ', ' + esc(r.source) : '') + '</div><div class="tags">' + tags.join('') + '</div></div>' +
      (quick ? '<div class="act"><button class="btn sm' + (quick[1] === 'open' ? '' : ' primary') + '" type="button" data-act="' + quick[1] + '" data-ref="' + r.ref + '">' + quick[0] + '</button></div>' : '<div></div>') + '</div>';
  }
  function list(items, empty, o) { return '<div class="list">' + (items.length ? items.map(r => row(r, o)).join('') : '<p class="empty">' + empty + '</p>') + '</div>'; }

  /* ---------- Today ---------- */
  function viewToday() {
    const all = S.all(), t = S.today(), c = S.counts(t, all), next = S.arrivingNext(all);
    const need = all.filter(r => r.status === 'pending').sort(byWhen);
    const service = all.filter(r => r.date === t && ['confirmed', 'seated'].includes(r.status)).sort(byWhen);
    const waiting = all.filter(r => r.status === 'alternative').sort(byWhen);
    const tell = all.filter(r => needsTelling(r) && r.status !== 'alternative' && r.date >= t && !service.includes(r)).sort(byWhen);
    const done = all.filter(r => r.date === t && ['completed', 'cancelled', 'declined', 'noshow'].includes(r.status)).sort(byWhen);
    const cell = (label, n, def, alert) => '<div' + (alert && n ? ' class="alert"' : '') + '><dt>' + label + '</dt><dd>' + n + '</dd><small>' + def + '</small></div>';
    return '<div class="bar"><h1>Today, ' + esc(S.niceDate(t)) + '</h1><div class="tools"><button class="btn primary" type="button" data-act="add">Add a reservation</button></div></div>' +
      (all.length ? '' : '<p class="note" style="margin-bottom:14px">The book is empty. Requests made on the guest site in this browser appear here. To see the desk at work, <button class="link" type="button" data-act="samples">load nine sample guests</button>.</p>') +
      '<dl class="counts">' +
      cell('Need a reply', c.awaitingReview + c.overdue, 'Requests nobody has answered, any date' + (c.overdue ? '. ' + c.overdue + ' already past' : ''), true) +
      cell('Confirmed to arrive', c.confirmedToday, 'Today\u2019s confirmed reservations not yet seated') +
      cell('Covers today', c.coversToday, 'Guests confirmed, seated or finished today. Pending not counted') +
      cell('Seated now', c.seatedNow, 'Guests at a table right now') +
      cell('Private inquiries', c.privateOpen, 'Cellar room inquiries still open, any date') +
      cell('Finished / lost', c.doneToday + ' / ' + c.lostToday, 'Today: completed / cancelled, declined or no-show') + '</dl>' +
      (next ? '<div class="next"><div><div class="lbl">' + (lateBy(next) >= 15 ? 'Expected ' + lateBy(next) + ' minutes ago, not seated yet' : 'Arriving next') + '</div><div class="who">' + esc(S.niceTime(next.time) + ', ' + next.name + ', ' + guests(next.party)) + '</div><div class="more">' + esc(next.room === 'cellar' ? 'Cellar room' : 'Garden') +
        (S.agreed(next).length ? '. Agreed: ' + esc(S.agreed(next).map(q => q.text.replace(/^Thinking of ordering: /, '')).join('; ')) : '. Nothing agreed in advance') + '</div></div><div class="acts"><button class="btn" type="button" data-act="seat" data-ref="' + next.ref + '">Seat now</button><button class="btn" type="button" data-open="' + next.ref + '">Open</button></div></div>'
        : '<div class="next none">No confirmed arrivals left today.</div>') +
      '<div class="cols"><div class="group"><header><h2>Need a reply</h2><p>Soonest first</p></header>' + list(need, 'Nothing is waiting for an answer.', { day: true }) +
      (c.pendingCoversToday ? '<p class="small muted" style="margin-top:6px">' + c.pendingCoversToday + ' guests are still only requested for today. They are not in Covers today.</p>' : '') + '</div>' +
      '<div class="group"><header><h2>Today\u2019s service</h2><p>Confirmed and seated</p></header>' + list(service, 'No confirmed reservations for today yet.') + '</div></div>' +
      (waiting.length ? '<div class="group"><header><h2>Waiting on the guest</h2><p>Another time was offered</p></header>' + list(waiting, '', { day: true }) + '</div>' : '') +
      (tell.length ? '<div class="group"><header><h2>Decided, guest not told</h2><p>Sending is manual</p></header>' + list(tell, '', { day: true }) + '</div>' : '') +
      (done.length ? '<div class="group"><header><h2>Finished today</h2><p>Completed, cancelled, declined, no-show</p></header>' + list(done, '') + '</div>' : '');
  }

  /* ---------- Reservations ---------- */
  function filtered(kind) {
    const t = S.today(); let l = S.search(ui.q, S.all());
    if (kind) l = l.filter(r => r.kind === kind);
    const d = ui.fDate;
    l = l.filter(r => d === 'all' ? true : d === 'upcoming' ? r.date >= t : d === 'today' ? r.date === t : d === 'tomorrow' ? r.date === S.addDays(t, 1) : d === 'week' ? r.date >= t && r.date <= S.addDays(t, 6) : d === 'past' ? r.date < t : r.date === d);
    if (ui.fRoom !== 'all') l = l.filter(r => r.room === ui.fRoom);
    if (ui.fStatus !== 'all') l = l.filter(r => ui.fStatus === 'open' ? ['pending', 'alternative'].includes(r.status) : r.status === ui.fStatus);
    return l.sort(byWhen);
  }
  function filterBar(kind) {
    const opt = (v, l, cur) => '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + l + '</option>', custom = /^\d{4}-/.test(ui.fDate);
    return '<div class="filters"><div class="f search"><label for="q">Search by guest name, reference or mobile</label><input class="in" id="q" type="search" value="' + esc(ui.q) + '" autocomplete="off"></div>' +
      '<div class="f"><label for="fDate">Date</label><select class="in" id="fDate">' + opt('upcoming', 'Today onwards', ui.fDate) + opt('today', 'Today', ui.fDate) + opt('tomorrow', 'Tomorrow', ui.fDate) + opt('week', 'Next 7 days', ui.fDate) + opt('past', 'Past', ui.fDate) + opt('all', 'All dates', ui.fDate) + opt('pick', custom ? S.niceDate(ui.fDate, true) : 'Pick a date', custom ? 'pick' : '') + '</select>' +
      '<input class="in" id="fPick" type="date" aria-label="Show one date" value="' + (custom ? ui.fDate : '') + '"' + (custom ? '' : ' hidden') + '></div>' +
      (kind ? '' : '<div class="f"><label for="fRoom">Room</label><select class="in" id="fRoom">' + opt('all', 'Both rooms', ui.fRoom) + opt('garden', 'Garden', ui.fRoom) + opt('cellar', 'Cellar room', ui.fRoom) + '</select></div>') +
      '<div class="f"><label for="fStatus">Status</label><select class="in" id="fStatus">' + opt('all', 'Every status', ui.fStatus) + opt('open', 'Open (needs a reply or offered)', ui.fStatus) + Object.keys(S.STATUS).map(k => opt(k, S.STATUS[k], ui.fStatus)).join('') + '</select></div></div>';
  }
  function viewReservations() {
    const l = filtered();
    return '<div class="bar"><h1>Reservations</h1><div class="tools"><button class="btn primary" type="button" data-act="add">Add a reservation</button></div></div>' + filterBar() +
      '<p class="small muted" style="margin-bottom:6px" id="resultCount">' + l.length + (l.length === 1 ? ' reservation' : ' reservations') + '</p><div id="results">' + list(l, 'No reservations match these filters.', { day: true }) + '</div>';
  }

  /* ---------- Private dining ---------- */
  function viewPrivate() {
    const all = S.all(), t = S.today(), st = S.settings(), cellar = all.filter(r => r.room === 'cellar' && r.date >= t).sort(byWhen);
    const open = cellar.filter(r => ['pending', 'alternative'].includes(r.status)), held = cellar.filter(r => ['confirmed', 'seated'].includes(r.status));
    const days = {}; cellar.filter(r => ['pending', 'alternative', 'confirmed', 'seated'].includes(r.status)).forEach(r => { (days[r.date] = days[r.date] || []).push(r); });
    const budget = r => !r.budget ? '' : r.budget.mode === 'help' ? 'Budget: asked for help deciding' : 'Guest\u2019s proposed budget: about ' + peso(r.budget.perHead) + ' a guest (' + peso(r.budget.perHead * r.party) + '). Not a quote';
    const card = r => '<div class="row"><div class="when">' + esc(S.niceTime(r.time)) + '<small>' + esc(r.date === t ? 'Today' : S.niceDate(r.date, true)) + '</small></div><div><button class="open" type="button" data-open="' + r.ref + '">' + esc(r.name) + '</button>' +
      '<div class="meta">' + esc([r.occasion, guests(r.party), r.ref].filter(Boolean).join(', ')) + '</div>' + (budget(r) ? '<div class="meta">' + esc(budget(r)) + '</div>' : '') +
      '<div class="tags"><span class="tag ' + r.status + '">' + S.STATUS[r.status] + '</span>' + S.conflicts(r, all, st).filter(c => c.hard && r.status !== 'confirmed' && r.status !== 'seated').map(() => '<span class="tag bad">Clashes with a held booking</span>').join('') + (r.sample ? '<span class="tag sample">Sample</span>' : '') + '</div></div>' +
      '<div class="act"><button class="btn sm" type="button" data-open="' + r.ref + '">Review</button></div></div>';
    return '<div class="bar"><h1>Private dining</h1><div class="tools"><button class="btn primary" type="button" data-act="add" data-room="cellar">Add a Cellar booking</button></div></div>' +
      '<p class="note">Sample rule in use: the Cellar room takes one party at a time, for ' + st.rooms.cellar.minutes + ' minutes, up to ' + st.rooms.cellar.seats + ' guests. These numbers are placeholders. Change them in Settings once the restaurant confirms its own.</p>' +
      '<div class="cols"><div class="group"><header><h2>Inquiries to answer</h2><p>' + open.length + ' open</p></header><div class="list">' + (open.length ? open.map(card).join('') : '<p class="empty">No open inquiries.</p>') + '</div></div>' +
      '<div class="group"><header><h2>Room held</h2><p>Confirmed bookings</p></header><div class="list">' + (held.length ? held.map(card).join('') : '<p class="empty">The Cellar room is not held on any coming date.</p>') + '</div></div></div>' +
      '<div class="group"><header><h2>The Cellar room by date</h2><p>Held is committed. Requested is not.</p></header><div class="list">' + (Object.keys(days).length ? Object.keys(days).sort().map(d => {
        const h = days[d].filter(r => ['confirmed', 'seated'].includes(r.status)), a = days[d].filter(r => !['confirmed', 'seated'].includes(r.status));
        return '<div class="row" style="grid-template-columns:110px minmax(0,1fr)"><div class="when">' + esc(d === t ? 'Today' : S.niceDate(d, true)) + '</div><div class="small">' +
          (h.length ? '<b>Held:</b> ' + h.map(r => esc(S.niceTime(r.time) + ' ' + r.name + ' (' + r.party + ')')).join(', ') : '<b>Free.</b>') + (a.length ? '<br><span class="muted">Requested: ' + a.map(r => esc(S.niceTime(r.time) + ' ' + r.name + ' (' + r.party + ')')).join(', ') + '</span>' : '') + '</div></div>';
      }).join('') : '<p class="empty">Nothing held or requested.</p>') + '</div></div>';
  }

  /* ---------- Menu ---------- */
  const catName = id => (HC.cats.find(c => c[0] === id) || ['', id])[1];
  const thumb = it => it.photo ? esc(it.photo) : it.img ? '../img/' + it.img + '-600.webp' : '';
  function viewMenu() {
    const q = ui.mq.trim().toLowerCase(), all = S.menu();
    const l = all.filter(it => (ui.mState === 'live' ? it.state !== 'archived' : ui.mState === 'all' ? true : it.state === ui.mState) && (!q || it.name.toLowerCase().includes(q) || catName(it.cat).toLowerCase().includes(q)));
    const opt = (v, t) => '<option value="' + v + '"' + (ui.mState === v ? ' selected' : '') + '>' + t + '</option>';
    const state = it => it.state === 'published' ? (it.soldOut ? '<span class="tag bad">Sold out today</span>' : '<span class="tag ok">On the menu</span>') : it.state === 'hidden' ? '<span class="tag">Hidden</span>' : '<span class="tag">Archived</span>';
    return '<div class="bar"><h1>Menu</h1><div class="tools">' + (S.canUndoMenu() ? '<button class="btn" type="button" data-act="undoMenu">Undo last menu change</button>' : '') + '<button class="btn primary" type="button" data-act="editItem" data-id="">Add a dish</button></div></div>' +
      '<p class="note" style="margin-bottom:12px">Changes go to the guest site when you press Save, not while you type. Dishes marked "Not confirmed" came from press articles: publish them once the kitchen confirms the name and details. A dish with no price shows "Ask for today\u2019s price" to guests.</p>' +
      '<div class="filters" style="grid-template-columns:minmax(0,2fr) minmax(0,1fr)"><div class="f search"><label for="mq">Search dishes</label><input class="in" id="mq" type="search" value="' + esc(ui.mq) + '" autocomplete="off"></div>' +
      '<div class="f"><label for="mState">Show</label><select class="in" id="mState">' + opt('live', 'On the menu and hidden') + opt('published', 'On the menu') + opt('hidden', 'Hidden') + opt('archived', 'Archived') + opt('all', 'Everything') + '</select></div></div>' +
      '<div class="list" id="mresults">' + (l.length ? l.map(it => '<div class="mrow">' + (thumb(it) ? '<img src="' + thumb(it) + '" alt="" loading="lazy" style="object-position:' + esc(it.pos) + '">' : '<div class="ph"></div>') +
        '<div><div class="name">' + esc(it.name) + '</div><div class="meta">' + esc(catName(it.cat)) + ', ' + (it.price == null ? 'no price set' : peso(it.price)) + (it.signature ? ', on the home page' : '') + '</div><div class="tags" style="display:flex;gap:6px;margin-top:4px">' + state(it) + (it.unconfirmed ? '<span class="tag warn">Not confirmed</span>' : '') + '</div></div>' +
        '<div class="act">' + (it.state === 'published' ? '<label class="check" style="padding:0"><input type="checkbox" data-sold="' + esc(it.id) + '"' + (it.soldOut ? ' checked' : '') + '>Sold out today</label>' : '') + '<button class="btn sm" type="button" data-act="editItem" data-id="' + esc(it.id) + '">Edit</button></div></div>').join('') : '<p class="empty">No dishes match.</p>') + '</div>';
  }
  function editorPreview(d) {
    const src = d.photo || (d.img ? '../img/' + d.img + '-600.webp' : ''), pv = Number(d.price);
    const price = d.soldOut ? 'Sold out today' : (d.price === '' || d.price == null) ? 'Ask for today\u2019s price' : isFinite(pv) && pv > 0 ? peso(pv) : 'Price not valid yet';
    const where = d.state === 'published' ? (d.signature ? 'Guests will see this on the home page and on the menu page.' : 'Guests will see this on the menu page.') + (d.soldOut ? ' It cannot be saved to a request while sold out.' : '') : d.state === 'hidden' ? 'Hidden: guests will not see this dish. It stays here for later.' : 'Archived: removed from the guest site and from the usual list here.';
    return (src ? '<img src="' + esc(src) + '" alt="" style="object-position:' + esc(d.pos) + '">' : '<div class="ph"></div>') + '<div class="pn">' + esc(d.name || 'Dish name') + '</div>' + (d.desc ? '<div class="pd">' + esc(d.desc) + '</div>' : '') +
      '<div class="pp">' + esc(price) + '</div>' + (d.serves || (d.diet || []).length ? '<div class="pd">' + esc([d.serves].concat(d.diet || []).filter(Boolean).join(', ')) + '</div>' : '') + '<p class="small muted">' + where + '</p>';
  }
  const DIETS = ['Vegetarian', 'Vegan', 'Contains nuts', 'Contains shellfish', 'Contains pork', 'Spicy'];
  function openEditor(id) {
    const it = id ? S.item(id) : { id: '', name: '', desc: '', cat: HC.cats[0][0], price: null, state: 'hidden', soldOut: false, signature: false, serves: '', diet: [], pos: '50% 50%', photo: '', img: '' };
    if (!it) return;
    ui.edit = { draft: Object.assign({}, it, { price: it.price == null ? '' : String(it.price), diet: (it.diet || []).slice() }), dirty: false, isNew: !id };
    const d = ui.edit.draft, pos = d.pos.split(' ').map(x => parseInt(x, 10));
    sheet.innerHTML = '<div class="dhead"><div><h2 id="sheetTitle">' + (id ? 'Edit ' + esc(it.name) : 'Add a dish') + '</h2><p class="status" id="edStatus">' + (id ? 'No changes yet.' : 'Not saved yet. New dishes start hidden.') + '</p></div><button class="btn sm" type="button" data-act="closeEditor">Close</button></div>' +
      '<form class="dbody" id="edForm" novalidate><div class="editor"><div class="fg">' +
      '<div class="f wide"><label for="e-name">Name</label><input class="in" id="e-name" name="name" value="' + esc(d.name) + '" maxlength="60"><p class="err" data-err="name" hidden></p></div>' +
      '<div class="f wide"><label for="e-desc">Short description</label><textarea class="in" id="e-desc" name="desc" maxlength="160" style="min-height:64px">' + esc(d.desc) + '</textarea><p class="err" data-err="desc" hidden></p></div>' +
      '<div class="f"><label for="e-cat">Category</label><select class="in" id="e-cat" name="cat">' + HC.cats.map(c => '<option value="' + c[0] + '"' + (d.cat === c[0] ? ' selected' : '') + '>' + c[1] + '</option>').join('') + '</select><p class="err" data-err="cat" hidden></p></div>' +
      '<div class="f"><label for="e-price">Price in pesos</label><input class="in" id="e-price" name="price" inputmode="decimal" value="' + esc(d.price) + '"><p class="hint">Leave blank until the price is confirmed.</p><p class="err" data-err="price" hidden></p></div>' +
      '<div class="f"><label for="e-serves">Serving note <span class="hint">(optional)</span></label><input class="in" id="e-serves" name="serves" value="' + esc(d.serves) + '" maxlength="40" placeholder="Good for 2 to 3"></div>' +
      '<div class="f"><label for="e-state">Where it appears</label><select class="in" id="e-state" name="state"><option value="published"' + (d.state === 'published' ? ' selected' : '') + '>On the menu</option><option value="hidden"' + (d.state === 'hidden' ? ' selected' : '') + '>Hidden for now</option><option value="archived"' + (d.state === 'archived' ? ' selected' : '') + '>Archived</option></select></div>' +
      '<div class="f wide"><label class="check"><input type="checkbox" name="soldOut"' + (d.soldOut ? ' checked' : '') + '>Sold out today (stays on the menu, marked sold out)</label><label class="check"><input type="checkbox" name="signature"' + (d.signature ? ' checked' : '') + '>Show among the six dishes on the home page</label></div>' +
      '<fieldset class="f wide" style="border:0;padding:0"><legend class="label">Dietary labels</legend><p class="hint">Tick only what the kitchen has confirmed. Guests rely on these.</p><div class="fg" style="gap:0 12px">' + DIETS.map(x => '<label class="check"><input type="checkbox" name="diet" value="' + x + '"' + (d.diet.includes(x) ? ' checked' : '') + '>' + x + '</label>').join('') + '</div></fieldset>' +
      '<div class="f wide"><label for="e-photo">Photo</label><input class="in" id="e-photo" type="file" accept="image/jpeg,image/png,image/webp"><p class="hint">Use the restaurant\u2019s own photo of this dish. It is resized before saving.</p><p class="err" data-err="photo" hidden></p>' +
      '<div class="fg"><div class="f"><label for="e-px">Crop: left to right</label><input id="e-px" name="px" type="range" min="0" max="100" value="' + (pos[0] || 50) + '"></div><div class="f"><label for="e-py">Crop: top to bottom</label><input id="e-py" name="py" type="range" min="0" max="100" value="' + (pos[1] || 50) + '"></div></div>' +
      (d.photo ? '<button class="link" type="button" data-act="dropPhoto" style="justify-self:start">Remove the uploaded photo</button>' : '') + '</div>' +
      '</div><div><p class="label" style="font-size:14px;font-weight:600;margin-bottom:6px">How guests will see it</p><div class="preview" id="edPreview">' + editorPreview(d) + '</div></div></div>' +
      '<div class="acts"><button class="btn primary big" type="submit">Save changes</button><button class="btn big" type="button" data-act="closeEditor">Cancel</button></div></form>';
    sheet.showModal();
  }
  function readEditor() {
    const f = $('#edForm').elements, d = ui.edit.draft;
    ['name', 'desc', 'cat', 'price', 'serves', 'state'].forEach(k => { d[k] = f[k].value; });
    d.price = d.price.trim().replace(/[₱,\s]/g, ''); d.soldOut = f.soldOut.checked; d.signature = f.signature.checked;
    d.diet = $$('[name=diet]:checked', sheet).map(x => x.value); d.pos = f.px.value + '% ' + f.py.value + '%';
    return d;
  }
  function editorErrors(e) { $$('[data-err]', sheet).forEach(p => { const m = e[p.dataset.err]; p.hidden = !m; p.textContent = m || ''; const i = $('#edForm').elements[p.dataset.err]; if (i && i.setAttribute) i.setAttribute('aria-invalid', m ? 'true' : 'false'); }); }
  function loadPhoto(file) {
    const err = m => editorErrors({ photo: m });
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return err('Choose a JPG, PNG or WebP photo.');
    if (file.size > 12 * 1024 * 1024) return err('That photo is over 12 MB. Choose a smaller one.');
    const img = new Image(), url = URL.createObjectURL(file);
    img.onerror = () => { URL.revokeObjectURL(url); err('That file could not be read as a photo. The dish keeps its current photo.'); };
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (img.naturalWidth < 600) return err('That photo is only ' + img.naturalWidth + ' pixels wide. Use one at least 600 wide so it stays sharp.');
      const k = Math.min(1, 1000 / img.naturalWidth), c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      ui.edit.draft.photo = c.toDataURL('image/jpeg', .8); ui.edit.dirty = true; editorErrors({});
      $('#edStatus').textContent = 'Photo added. Not saved yet.'; $('#edPreview').innerHTML = editorPreview(readEditor());
    };
    img.src = url;
  }

  /* ---------- Settings ---------- */
  function viewSettings() {
    const st = S.settings(), names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], all = S.all(), t = S.today();
    const hasSamples = all.some(r => r.sample);
    return '<div class="bar"><h1>Settings</h1></div><div class="settings">' +
      '<form class="panel" id="setNotice"><h2>Notice on the guest site</h2><label class="check"><input type="checkbox" name="on"' + (st.notice.on ? ' checked' : '') + '>Show the notice under the first photo</label>' +
      '<div class="f"><label for="s-notice">Notice text</label><input class="in" id="s-notice" name="text" maxlength="140" value="' + esc(st.notice.text) + '"></div><div class="acts"><button class="btn primary" type="submit">Save notice</button><span class="status" data-status></span></div></form>' +
      '<form class="panel" id="setClosed"><h2>Closed dates</h2><p class="small muted">Guests cannot pick a closed date. Reservations already on that date are not changed: review them yourself.</p>' +
      '<div class="fg"><div class="f"><label for="s-cdate">Date</label><input class="in" id="s-cdate" name="date" type="date" min="' + t + '"></div><div class="f"><label for="s-cnote">Reason shown to guests <span class="hint">(optional)</span></label><input class="in" id="s-cnote" name="note" maxlength="40"></div></div>' +
      '<div class="acts"><button class="btn primary" type="submit">Add closed date</button><span class="status" data-status></span></div>' +
      '<ul class="plain">' + ((st.closures || []).length ? st.closures.slice().sort((a, b) => a.date < b.date ? -1 : 1).map(c => { const n = all.filter(r => r.date === c.date && ['pending', 'confirmed', 'alternative'].includes(r.status)).length; return '<li><span><b>' + esc(S.niceDate(c.date)) + '</b>' + (c.note ? ', ' + esc(c.note) : '') + (n ? ' <span class="tag warn">' + n + ' open on this date</span>' : '') + '</span><button class="btn sm" type="button" data-act="unclose" data-date="' + c.date + '">Reopen</button></li>'; }).join('') : '<li class="muted">No closed dates set.</li>') + '</ul></form>' +
      '<form class="panel" id="setHours"><h2>Opening hours</h2><p class="small muted">Starting values are the hours on the Google listing. The restaurant has not confirmed them yet.</p><div class="hours">' +
      [1, 2, 3, 4, 5, 6, 0].map(d => { const h = st.hours[d]; return '<div class="d"><span>' + names[d] + '</span><input class="in" type="time" name="o' + d + '" aria-label="' + names[d] + ' opens" value="' + (h ? S.toTime(h[0]) : '11:00') + '"><input class="in" type="time" name="c' + d + '" aria-label="' + names[d] + ' closes" value="' + (h ? S.toTime(h[1]) : '21:00') + '"><label class="check" style="padding:0"><input type="checkbox" name="x' + d + '"' + (h ? '' : ' checked') + '>Closed</label></div>'; }).join('') +
      '</div><label class="check"><input type="checkbox" name="confirmed"' + (st.hoursConfirmed ? ' checked' : '') + '>The restaurant has confirmed these hours. Show "Open now" and "Closed" on the guest site.</label><div class="f"><label for="s-last">Last time guests can request, minutes before closing</label><input class="in" id="s-last" name="last" type="number" min="0" max="240" step="15" value="' + st.lastRequestBefore + '" style="max-width:140px"></div><div class="acts"><button class="btn primary" type="submit">Save hours</button><span class="status" data-status></span></div></form>' +
      '<form class="panel" id="setRooms"><h2>Capacity rules</h2><p class="note warn">Sample numbers, so the desk can show how clashes are handled. They are not the restaurant\u2019s seating plan. Enter the real ones before relying on any warning.</p>' +
      ['garden', 'cellar'].map(k => '<div class="fg"><div class="f"><label for="s-seats-' + k + '">' + esc(st.rooms[k].label) + ': guests at once</label><input class="in" id="s-seats-' + k + '" name="seats-' + k + '" type="number" min="1" max="500" value="' + st.rooms[k].seats + '"><p class="err" data-err="seats-' + k + '" hidden></p></div><div class="f"><label for="s-min-' + k + '">Minutes a party stays</label><input class="in" id="s-min-' + k + '" name="minutes-' + k + '" type="number" min="30" max="480" step="15" value="' + st.rooms[k].minutes + '"><p class="err" data-err="minutes-' + k + '" hidden></p></div></div>').join('') +
      '<p class="small muted">Garden: a warning appears when confirmed guests at the same time would pass the limit, and staff may still confirm. Cellar room: one party at a time, and a second overlapping booking cannot be confirmed.</p><div class="acts"><button class="btn primary" type="submit">Save rules</button><span class="status" data-status></span></div></form>' +
      '<div class="panel"><h2>Sample data</h2><p class="small muted">Everything on this desk lives in this browser\u2019s storage. It is not shared with other phones or computers, and clearing the browser erases it.</p><div class="acts"><button class="btn" type="button" data-act="samples"' + (hasSamples ? ' disabled' : '') + '>' + (hasSamples ? 'Sample guests are loaded' : 'Load nine sample guests') + '</button><button class="btn danger" type="button" data-act="reset">' + (ui.armed === 'reset' ? 'Press again to erase everything here' : 'Reset the demo') + '</button></div><p class="small muted">Reset erases every reservation, menu edit and setting saved in this browser and puts the starting content back.</p></div>' +
      '<div class="panel"><h2>Before this can take real bookings</h2><ul class="todo"><li>Staff sign-in, with a role for each person</li><li>A shared database, so every device sees the same book</li><li>The server, not the browser, checking who may read or change a reservation</li><li>The server refusing double bookings when two people confirm at once</li><li>Backups and a way to restore them</li><li>A privacy notice and a rule for how long guest details are kept</li><li>A real messaging service, if confirmations should send themselves</li><li>The restaurant\u2019s own hours, capacity, prices and policies</li></ul></div></div>';
  }

  /* ---------- the booking drawer ---------- */
  function message(r) {
    const first = r.name.split(' ')[0], w = S.niceDate(r.date) + ' at ' + S.niceTime(r.time), sign = ' Herbs & Cellar, SM City Cebu, ' + HC.phoneNice + '.';
    const yes = S.agreed(r).map(q => S.agreedText(q)), no = r.requests.filter(q => q.decision === 'declined').map(q => q.text.replace(/^Thinking of ordering: /, ''));
    const extra = (yes.length ? ' ' + yes.join('. ') + '.' : '') + (no.length ? ' Sorry, we cannot arrange: ' + no.join('; ') + '.' : '');
    if (r.status === 'confirmed') return 'Hi ' + first + ', your ' + (r.room === 'cellar' ? 'Cellar room booking' : 'table') + ' for ' + guests(r.party) + ' on ' + w + ' is confirmed. Reference ' + r.ref + '.' + extra + ' To change or cancel, please call us.' + sign;
    if (r.status === 'alternative' && r.alt) return 'Hi ' + first + ', we cannot offer ' + w + ' for ' + guests(r.party) + '. We can offer ' + S.niceDate(r.alt.date) + ' at ' + S.niceTime(r.alt.time) + ' instead. Please reply or call to accept. Reference ' + r.ref + '.' + sign;
    if (r.status === 'declined') return 'Hi ' + first + ', we are sorry, we cannot take your request for ' + guests(r.party) + ' on ' + w + '. Please call us if another day would suit you. Reference ' + r.ref + '.' + sign;
    if (r.status === 'cancelled') return 'Hi ' + first + ', your reservation for ' + w + ' has been cancelled. Reference ' + r.ref + '.' + sign;
    return 'Hi ' + first + ', we have your request for ' + guests(r.party) + ' on ' + w + '. It is not confirmed yet. Reference ' + r.ref + '.' + sign;
  }
  function drawerHtml(r) {
    const st = S.settings(), cap = S.capacity(r), cf = ['pending', 'alternative'].includes(r.status) ? S.conflicts(r) : [], told = S.told(r);
    const facts = [['When', S.niceDate(r.date) + ', ' + S.niceTime(r.time)], ['Party', guests(r.party)], ['Room', roomName(r.room)], ['Mobile', r.phone || 'Not given'], ['Came in by', r.source]];
    if (r.occasion) facts.push(['Occasion', r.occasion]);
    if (r.seating) facts.push(['Seating', r.seating]);
    if (r.budget) facts.push(['Guest\u2019s budget', r.budget.mode === 'help' ? 'Asked for help deciding' : 'About ' + peso(r.budget.perHead) + ' a guest, ' + peso(r.budget.perHead * r.party) + ' in all. Their own figure, not a quote']);
    if (r.notes) facts.push(['Guest\u2019s note', r.notes]);
    if (r.status === 'alternative' && r.alt) facts.push(['Offered instead', S.niceDate(r.alt.date) + ', ' + S.niceTime(r.alt.time)]);
    const A = (act, label, cls) => '<button class="btn ' + (cls || '') + '" type="button" data-act="' + act + '" data-ref="' + r.ref + '">' + label + '</button>';
    const acts = { pending: A('confirm', 'Confirm reservation', 'primary big') + A('altOpen', 'Offer another time') + A('decline', 'Decline', 'danger'),
      alternative: A('acceptAlt', 'Guest accepted the new time', 'primary big') + A('altOpen', 'Offer a different time') + A('reopen', 'Back to awaiting') + A('decline', 'Decline', 'danger'),
      confirmed: A('seat', 'Mark as seated', 'primary big') + A('noshow', 'No-show') + A('cancel', 'Cancel reservation', 'danger'),
      seated: A('complete', 'Mark as completed', 'primary big') + A('unseat', 'Not seated after all'),
      completed: A('uncomplete', 'Reopen as seated'), declined: A('reopen', 'Reopen the request'), cancelled: A('reopen', 'Reopen the request'), noshow: A('seat', 'They arrived: mark as seated', 'primary') + A('unnoshow', 'Back to confirmed') }[r.status];
    const canUndo = r.history.some(h => h.action === 'status' && !h.undone);
    const slots = ui.alt ? S.slots(ui.alt.date) : [];
    const who = { guest: 'Guest', staff: 'Staff' }, hist = h => h.action === 'created' ? 'Request created' : h.action === 'status' ? S.STATUS[h.from] + ' to ' + S.STATUS[h.to] + (h.undone ? ' (undone)' : '') : h.action === 'undo' ? 'Undone: back to ' + S.STATUS[h.to] : h.note || h.action;
    const stamp = iso => { const m = S.manila(Date.parse(iso)); return S.niceDate(m.date, true) + ', ' + S.niceTime(m.minutes); };
    const text = ui.msg != null ? ui.msg : message(r), fictional = /^09\d\d555/.test(r.phone);
    return '<div class="dhead"><div><h2 id="drawerTitle">' + esc(r.name) + '</h2><p class="small muted">' + esc(r.ref) + (r.sample ? ', sample guest' : '') + '</p><p style="margin-top:6px"><span class="tag ' + r.status + '">' + S.STATUS[r.status] + '</span></p></div><button class="btn sm" type="button" data-act="closeDrawer">Close</button></div><div class="dbody">' +
      '<p class="note bad" id="drawerError" role="alert" tabindex="-1" hidden></p>' +
      '<dl class="facts">' + facts.map(f => '<dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd>').join('') + '</dl>' +
      '<section><h3>Room at that time (sample rules)</h3><p class="small">' + (cap.exclusive ? (cap.holders.length ? 'The Cellar room is held by ' + esc(cap.holders.join(', ')) + '.' : 'The Cellar room is free.') : cap.committed + ' of ' + cap.seats + ' garden seats committed to other confirmed parties.') + (cap.pending ? ' ' + cap.pending + ' more guests are requested but not confirmed.' : '') + '</p>' +
      cf.map(c => '<p class="note ' + (c.hard ? 'bad' : 'warn') + '">' + esc(c.text) + (c.hard ? ' It cannot be confirmed at this time.' : ' You can still confirm.') + '</p>').join('') + '</section>' +
      '<section><h3>Decision</h3><div class="acts">' + acts + '</div>' + (canUndo ? '<button class="link" type="button" data-act="undo" data-ref="' + r.ref + '" style="justify-self:start">Undo the last status change</button>' : '') +
      (ui.alt ? '<form class="panel" id="altForm"><h3>Offer another time</h3><div class="fg"><div class="f"><label for="a-date">Date</label><input class="in" id="a-date" name="date" type="date" min="' + S.today() + '" value="' + ui.alt.date + '"></div><div class="f"><label for="a-time">Time</label><select class="in" id="a-time" name="time">' + (slots.length ? slots.map(t => '<option value="' + t + '"' + (t === ui.alt.time ? ' selected' : '') + '>' + S.niceTime(t) + '</option>').join('') : '<option value="">Closed that day</option>') + '</select></div></div><p class="err" id="altErr" style="color:var(--bad);font-weight:600;font-size:14px" hidden></p><div class="acts"><button class="btn primary" type="submit">Propose this time</button><button class="btn" type="button" data-act="altClose">Cancel</button></div><p class="small muted">The request stays unconfirmed until the guest accepts.</p></form>' : '') + '</section>' +
      (r.requests.length ? '<section><h3>What the guest asked for</h3><p class="small muted">Nothing here is promised until you agree to it. Only agreed lines go into the message.</p><ul class="asks">' + r.requests.map(q => { const it = q.type === 'dish' ? S.item(q.dish) : null, gone = it && (it.soldOut || it.state !== 'published');
        return '<li><span class="q">' + esc(q.text) + (gone ? ' <span class="tag bad">' + (it.soldOut ? 'Sold out today' : 'Off the menu') + '</span>' : '') + '</span><div class="seg" role="group" aria-label="Decision for: ' + esc(q.text) + '"><button type="button" data-act="ask" data-ref="' + r.ref + '" data-id="' + esc(q.id) + '" data-to="accepted" aria-pressed="' + (q.decision === 'accepted') + '">' + (q.type === 'dish' ? 'Agree to prepare' : 'Agree') + '</button><button class="no" type="button" data-act="ask" data-ref="' + r.ref + '" data-id="' + esc(q.id) + '" data-to="declined" aria-pressed="' + (q.decision === 'declined') + '">Cannot do</button></div></li>'; }).join('') + '</ul></section>' : '') +
      '<section><h3>Tell the guest</h3><p><span class="tag ' + TOLD[told][1] + '">' + TOLD[told][0] + '</span></p><p class="small muted">This desk does not send messages and cannot know whether one arrived. Copy the text or open it on this phone, send it yourself, then mark the guest as told.</p>' +
      '<div class="f"><label for="msg">Message to the guest</label><textarea class="in" id="msg" rows="5">' + esc(text) + '</textarea></div>' +
      '<div class="acts"><button class="btn" type="button" data-act="copy" data-ref="' + r.ref + '">Copy message</button>' +
      (r.phone && !fictional ? '<a class="btn" data-act="sms" data-ref="' + r.ref + '" href="sms:' + esc(r.phone) + '?&body=' + encodeURIComponent(text) + '">Prepare text on this phone</a><a class="btn" href="tel:' + esc(r.phone) + '">Call guest</a>' : '') +
      '<button class="btn" type="button" data-act="told" data-ref="' + r.ref + '">Mark guest as told</button></div>' + (fictional ? '<p class="small muted">Sample guest with a made-up 555 number, so texting and calling are switched off.</p>' : '') +
      (r.comms.length ? '<ul class="hist">' + r.comms.slice().reverse().map(c => '<li><b>' + ({ prepared: c.channel === 'copy' ? 'Message copied' : 'Text prepared on this phone', 'marked-sent': 'Staff marked the guest as told', called: 'Staff logged a call' }[c.outcome]) + '</b>, ' + esc(stamp(c.at)) + '. Delivery not tracked.</li>').join('') + '</ul>' : '') + '</section>' +
      '<section><h3>Staff notes</h3><div class="f"><label for="internal">Only staff see this. It never goes to the guest.</label><textarea class="in" id="internal" data-ref="' + r.ref + '">' + esc(r.internal) + '</textarea><span class="status" id="internalStatus"></span></div></section>' +
      '<section><h3>History</h3><ul class="hist">' + r.history.slice().reverse().map(h => '<li><b>' + esc(hist(h)) + '</b>' + (h.action === 'status' && h.note ? ' (' + esc(h.note) + ')' : '') + ', ' + (who[h.by] || 'Staff') + ', ' + esc(stamp(h.at)) + '</li>').join('') + '</ul></section></div>';
  }
  function openDrawer(ref, keep) {
    const r = S.get(ref); if (!r) return;
    if (!keep) { ui.alt = null; ui.msg = null; }
    ui.ref = ref; const y = drawer.scrollTop; drawer.innerHTML = drawerHtml(r);
    if (!drawer.open) drawer.showModal(); else drawer.scrollTop = y;
  }
  function drawerError(text) { const e = $('#drawerError'); if (!e) return toast(text); e.textContent = text; e.hidden = false; drawer.scrollTop = 0; e.focus(); }

  /* ---------- add a reservation by hand ---------- */
  function openAdd(room) {
    const now = S.manila(), t = S.toTime(Math.min(1410, Math.ceil(now.minutes / 15) * 15));
    sheet.innerHTML = '<div class="dhead"><div><h2 id="sheetTitle">Add a reservation</h2><p class="small muted">For walk-ins, phone calls and messages.</p></div><button class="btn sm" type="button" data-act="closeSheet">Close</button></div>' +
      '<form class="dbody" id="addForm" novalidate><p class="note bad" id="addError" role="alert" tabindex="-1" hidden></p><div class="fg">' +
      '<div class="f"><label for="n-src">Came in by</label><select class="in" id="n-src" name="source"><option>Walk-in</option><option>Phone</option><option>Messenger</option></select></div>' +
      '<div class="f"><label for="n-as">Save as</label><select class="in" id="n-as" name="as"><option value="seated">Seated now</option><option value="confirmed">Confirmed</option><option value="pending">Awaiting confirmation</option></select></div>' +
      '<div class="f"><label for="n-name">Name</label><input class="in" id="n-name" name="name" autocomplete="off"><p class="err" data-err="name" hidden></p></div>' +
      '<div class="f"><label for="n-phone">Mobile <span class="hint">(optional)</span></label><input class="in" id="n-phone" name="phone" type="tel" inputmode="tel" autocomplete="off"><p class="err" data-err="phone" hidden></p></div>' +
      '<div class="f"><label for="n-party">Guests</label><input class="in" id="n-party" name="party" type="number" min="1" max="200" value="2"><p class="err" data-err="party" hidden></p></div>' +
      '<div class="f"><label for="n-room">Room</label><select class="in" id="n-room" name="room"><option value="garden">Garden dining room</option><option value="cellar"' + (room === 'cellar' ? ' selected' : '') + '>The Cellar room</option></select></div>' +
      '<div class="f"><label for="n-date">Date</label><input class="in" id="n-date" name="date" type="date" value="' + now.date + '"><p class="err" data-err="date" hidden></p></div>' +
      '<div class="f"><label for="n-time">Time</label><input class="in" id="n-time" name="time" type="time" step="900" value="' + t + '"><p class="err" data-err="time" hidden></p></div>' +
      '<div class="f wide"><label for="n-notes">Guest\u2019s note <span class="hint">(optional)</span></label><input class="in" id="n-notes" name="notes" maxlength="300"></div></div>' +
      '<div class="acts"><button class="btn primary big" type="submit">Save reservation</button><button class="btn big" type="button" data-act="closeSheet">Cancel</button></div></form>';
    if (room === 'cellar') $('#n-as').value = 'confirmed';
    sheet.showModal(); $('#n-name').focus();
  }

  /* ---------- render ---------- */
  function render() {
    $$('#nav button').forEach(b => { if (b.dataset.view === ui.view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    const m = S.manila(); $('#clock').textContent = S.niceDate(m.date) + ', ' + S.niceTime(m.minutes) + ' in Cebu';
    view.innerHTML = { today: viewToday, reservations: viewReservations, private: viewPrivate, menu: viewMenu, settings: viewSettings }[ui.view]();
  }
  function go(v) { ui.view = VIEWS.includes(v) ? v : 'today'; ui.armed = null; if (location.hash.slice(1) !== ui.view) history.replaceState(null, '', '#' + ui.view); render(); window.scrollTo(0, 0); }
  function refresh() { render(); if (drawer.open && ui.ref && !drawer.contains(document.activeElement && document.activeElement.matches('textarea,input,select') ? document.activeElement : null)) openDrawer(ui.ref, true); }
  function status(ref, to, opts, label) {
    const r = S.setStatus(ref, to, opts);
    if (!r.ok) { if (drawer.open) drawerError(fail(r)); else { openDrawer(ref); drawerError(fail(r)); } return false; }
    ui.msg = null; render(); if (drawer.open) openDrawer(ref, true);
    toast(label || (r.reservation.name + ': ' + S.STATUS[to]), { act: 'undo', ref }); return true;
  }

  document.addEventListener('click', e => {
    const nav = e.target.closest('#nav button'), open = e.target.closest('[data-open]'), a = e.target.closest('[data-act]');
    if (nav) return go(nav.dataset.view);
    if (open) return openDrawer(open.dataset.open);
    if (!a) return;
    const act = a.dataset.act, ref = a.dataset.ref, r = ref ? S.get(ref) : null;
    if (act !== 'reset') ui.armed = null;
    switch (act) {
      case 'open': return openDrawer(ref);
      case 'add': return openAdd(a.dataset.room);
      case 'closeDrawer': drawer.close(); return;
      case 'closeSheet': sheet.close(); return;
      case 'confirm': {
        const c = S.conflicts(r), soft = c.filter(x => !x.hard);
        if (!c.some(x => x.hard) && soft.length && a.dataset.sure !== '1') { a.dataset.sure = '1'; a.textContent = 'Over the sample limit. Confirm anyway'; return; }
        return status(ref, 'confirmed', { force: a.dataset.sure === '1' });
      }
      case 'decline': return status(ref, 'declined');
      case 'cancel': return status(ref, 'cancelled');
      case 'seat': return status(ref, 'seated');
      case 'complete': return status(ref, 'completed');
      case 'noshow': return status(ref, 'noshow');
      case 'reopen': return status(ref, 'pending');
      case 'unseat': case 'unnoshow': return status(ref, 'confirmed');
      case 'uncomplete': return status(ref, 'seated');
      case 'acceptAlt': { const x = S.acceptAlternative(ref, { by: 'staff' }); if (!x.ok) return drawerError(fail(x)); ui.msg = null; render(); openDrawer(ref, true); return toast(x.reservation.name + ': moved and confirmed', { act: 'undo', ref }); }
      case 'undo': { const x = S.undoStatus(ref); if (!x.ok) return toast(fail(x)); ui.msg = null; render(); if (drawer.open) openDrawer(ref, true); return toast(x.reservation.name + ': back to ' + S.STATUS[x.reservation.status]); }
      case 'altOpen': ui.alt = { date: r.alt ? r.alt.date : r.date, time: r.alt ? r.alt.time : '' }; openDrawer(ref, true); $('#a-date').focus(); return;
      case 'altClose': ui.alt = null; return openDrawer(ui.ref, true);
      case 'ask': { const x = S.decide(ref, a.dataset.id, a.getAttribute('aria-pressed') === 'true' ? null : a.dataset.to); if (!x.ok) return drawerError(fail(x)); ui.msg = null; render(); return openDrawer(ref, true); }
      case 'copy': {
        const text = $('#msg').value, done = ok => { if (ok) { S.logComm(ref, { channel: 'copy', outcome: 'prepared' }); ui.msg = text; render(); openDrawer(ref, true); toast('Message copied. Nothing has been sent.'); } else toast('Copying is blocked here. Select the text and copy it by hand.'); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => done(true), () => done(false)); else { $('#msg').select(); done(document.execCommand('copy')); }
        return;
      }
      case 'sms': a.href = 'sms:' + r.phone + '?&body=' + encodeURIComponent($('#msg').value); ui.msg = $('#msg').value; S.logComm(ref, { channel: 'sms', outcome: 'prepared' }); setTimeout(() => { render(); if (drawer.open) openDrawer(ref, true); }, 300); return;
      case 'told': S.logComm(ref, { channel: 'manual', outcome: 'marked-sent' }); render(); openDrawer(ref, true); return toast('Marked as told by staff. Delivery is not tracked.');
      case 'samples': S.loadSamples(); render(); return toast('Nine sample guests loaded.');
      case 'reset': if (ui.armed !== 'reset') { ui.armed = 'reset'; return render(); } ui.armed = null; S.reset(); render(); return toast('Demo reset. The book is empty and the starting menu is back.');
      case 'unclose': { const st = S.settings(); S.saveSettings({ closures: st.closures.filter(c => c.date !== a.dataset.date) }); render(); return toast('Reopened ' + S.niceDate(a.dataset.date) + '.'); }
      case 'editItem': return openEditor(a.dataset.id);
      case 'closeEditor': if (ui.edit && ui.edit.dirty && a.dataset.sure !== '1') { a.dataset.sure = '1'; a.textContent = 'Discard changes'; return; } ui.edit = null; sheet.close(); return;
      case 'dropPhoto': ui.edit.draft.photo = ''; ui.edit.dirty = true; a.remove(); $('#edStatus').textContent = 'Photo removed. Not saved yet.'; $('#edPreview').innerHTML = editorPreview(readEditor()); return;
      case 'undoMenu': { const x = S.undoMenu(); render(); return toast(x.ok ? 'Last menu change undone.' : fail(x)); }
    }
  });

  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'q') { ui.q = t.value; const l = filtered(); $('#results').innerHTML = list(l, 'No reservations match these filters.', { day: true }); $('#resultCount').textContent = l.length + (l.length === 1 ? ' reservation' : ' reservations'); }
    if (t.id === 'mq') { ui.mq = t.value; const pos = t.selectionStart; render(); const n = $('#mq'); n.focus(); n.setSelectionRange(pos, pos); }
    if (t.id === 'msg') ui.msg = t.value;
    if (t.id === 'internal') $('#internalStatus').textContent = 'Not saved yet';
    if (t.closest('#edForm') && t.type !== 'file') { ui.edit.dirty = true; $('#edStatus').textContent = 'Changes not saved yet.'; $('#edStatus').className = 'status'; $('#edPreview').innerHTML = editorPreview(readEditor()); }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'fDate') { if (t.value === 'pick') { $('#fPick').hidden = false; $('#fPick').focus(); return; } ui.fDate = t.value; render(); }
    if (t.id === 'fPick' && S.validDate(t.value)) { ui.fDate = t.value; render(); }
    if (t.id === 'fRoom') { ui.fRoom = t.value; render(); }
    if (t.id === 'fStatus') { ui.fStatus = t.value; render(); }
    if (t.id === 'mState') { ui.mState = t.value; render(); }
    if (t.id === 'a-date') { ui.alt = { date: t.value, time: '' }; openDrawer(ui.ref, true); $('#a-date').focus(); }
    if (t.id === 'e-photo') loadPhoto(t.files[0]);
    if (t.id === 'internal') { const x = S.setInternal(t.dataset.ref, t.value), s = $('#internalStatus'); s.textContent = x.ok ? 'Saved' : 'Could not save'; s.className = 'status ' + (x.ok ? 'ok' : 'bad'); }
    if (t.dataset.sold) { const it = S.item(t.dataset.sold), x = S.saveItem(Object.assign(it, { soldOut: t.checked })); render(); toast(x.ok ? it.name + (t.checked ? ': sold out today' : ': available again') : fail(x), x.ok ? { act: 'undoMenu' } : null); }
  });
  document.addEventListener('submit', e => {
    e.preventDefault(); const f = e.target, el = f.elements, say = (ok, text) => { const s = $('[data-status]', f); if (s) { s.textContent = text; s.className = 'status ' + (ok ? 'ok' : 'bad'); } };
    if (f.id === 'altForm') { const x = S.proposeAlternative(ui.ref, { date: el.date.value, time: el.time.value }); if (!x.ok) { const p = $('#altErr'); p.textContent = fail(x); p.hidden = false; return; } ui.alt = null; ui.msg = null; render(); openDrawer(ui.ref, true); toast(x.reservation.name + ': another time proposed', { act: 'undo', ref: ui.ref }); }
    if (f.id === 'addForm') {
      const as = el.as.value, x = S.createRequest({ kind: el.room.value === 'cellar' ? 'private' : 'table', room: el.room.value, date: el.date.value, time: el.time.value, party: el.party.value === '' ? NaN : Number(el.party.value), name: el.name.value, phone: el.phone.value, notes: el.notes.value, source: el.source.value }, { staff: true });
      $$('[data-err]', f).forEach(p => { const m = x.errors && x.errors[p.dataset.err]; p.hidden = !m; p.textContent = m || ''; el[p.dataset.err].setAttribute('aria-invalid', m ? 'true' : 'false'); });
      if (!x.ok) { if (x.errors) { const first = Object.keys(x.errors)[0]; if (el[first]) el[first].focus(); } else { const p = $('#addError'); p.textContent = fail(x); p.hidden = false; p.focus(); } return; }
      const ref = x.reservation.ref; let note = '';
      if (as !== 'pending') { const c = S.setStatus(ref, 'confirmed', { force: true, note: el.source.value }); if (!c.ok) note = ' It was saved as awaiting confirmation: ' + fail(c); else if (as === 'seated') S.setStatus(ref, 'seated'); }
      sheet.close(); render(); toast(x.reservation.name + ' added.' + note); if (note) openDrawer(ref);
    }
    if (f.id === 'edForm') {
      const d = readEditor(), x = S.saveItem(d);
      if (!x.ok) { editorErrors(x.errors || {}); const s = $('#edStatus'); s.textContent = x.storage ? 'Not saved: this browser is out of storage. Try a smaller photo.' : 'Not saved. Check the marked fields.'; s.className = 'status bad'; const bad = $('[aria-invalid=true]', sheet); if (bad) bad.focus(); return; }
      ui.edit = null; sheet.close(); render(); toast(x.item.name + ' saved. The guest site is updated.', { act: 'undoMenu' });
    }
    if (f.id === 'setNotice') { const x = S.saveSettings({ notice: { on: el.on.checked, text: el.text.value.trim() } }); say(x.ok, x.ok ? 'Saved. Showing on the guest site: ' + (el.on.checked && el.text.value.trim() ? 'yes' : 'no') : fail(x)); }
    if (f.id === 'setClosed') { if (!S.validDate(el.date.value)) return say(false, 'Choose a date.'); const st = S.settings(), x = S.saveSettings({ closures: (st.closures || []).filter(c => c.date !== el.date.value).concat({ date: el.date.value, note: el.note.value.trim() }) }); if (x.ok) { render(); toast('Closed on ' + S.niceDate(el.date.value) + '. Guests can no longer pick it.'); } else say(false, fail(x)); }
    if (f.id === 'setHours') { const hours = {}; for (let d = 0; d < 7; d++) hours[d] = el['x' + d].checked ? null : [S.toMin(el['o' + d].value), S.toMin(el['c' + d].value)]; const x = S.saveSettings({ hours, hoursConfirmed: el.confirmed.checked, lastRequestBefore: Math.max(0, Number(el.last.value) || 0) }); say(x.ok, x.ok ? 'Saved. The guest site now offers these times.' : Object.values(x.errors || {})[0] || fail(x)); }
    if (f.id === 'setRooms') { const st = S.settings(), rooms = {}; ['garden', 'cellar'].forEach(k => { rooms[k] = Object.assign({}, st.rooms[k], { seats: Number(el['seats-' + k].value), minutes: Number(el['minutes-' + k].value) }); }); const x = S.saveSettings({ rooms }); $$('[data-err]', f).forEach(p => { const m = x.errors && x.errors[p.dataset.err]; p.hidden = !m; p.textContent = m || ''; }); say(x.ok, x.ok ? 'Saved.' : 'Not saved. Check the marked fields.'); }
  });
  drawer.addEventListener('close', () => { ui.ref = null; ui.alt = null; ui.msg = null; });
  drawer.addEventListener('click', e => { if (e.target === drawer) drawer.close(); });
  sheet.addEventListener('cancel', e => { if (ui.edit && ui.edit.dirty) { e.preventDefault(); $('#edStatus').textContent = 'You have unsaved changes. Save, or press Cancel twice to discard.'; $('#edStatus').className = 'status bad'; } });

  window.addEventListener('hashchange', () => go(location.hash.slice(1)));
  S.subscribe(refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  setInterval(() => { if (!drawer.open && !sheet.open && !view.contains(document.activeElement && document.activeElement.matches('input,select,textarea') ? document.activeElement : null)) render(); }, 60000);
  go(location.hash.slice(1) || 'today');
})();
