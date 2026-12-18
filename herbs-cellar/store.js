/* Herbs & Cellar sample: the reservation book, menu and settings.
   One file, used by the guest pages, the owner desk and the tests (it also loads in Node).

   SAMPLE MODE. Everything is kept in this browser's localStorage. Nothing is sent anywhere:
   no server, no messages, no other device. A request "received" here means "saved to this
   browser's sample book and read back", nothing more. At launch these same calls must be
   backed by a server that checks sign-in, capacity and conflicts itself. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.HCStore = api;
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';
  var K = { res: 'hc3:reservations', menu: 'hc3:menu', menuPrev: 'hc3:menu-previous', settings: 'hc3:settings', ping: 'hc3:ping' };
  var storage = null, seed = null, clock = function () { return Date.now(); };
  try { storage = root.localStorage; } catch (e) {}
  if (root.HC) seed = root.HC;

  /* ---------- time: the restaurant runs on Asia/Manila (UTC+8, no daylight saving) ---------- */
  function pad(n) { return String(n).padStart(2, '0'); }
  function manila(ms) {
    var d = new Date((ms == null ? clock() : ms) + 8 * 3600e3);
    return { date: d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()), minutes: d.getUTCHours() * 60 + d.getUTCMinutes(), dow: d.getUTCDay() };
  }
  function today() { return manila().date; }
  function parts(date) { var p = String(date).split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); }
  function validDate(date) { if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return false; var d = parts(date); return !isNaN(d) && d.toISOString().slice(0, 10) === date; }
  function addDays(date, n) { var d = parts(date); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function dow(date) { return parts(date).getUTCDay(); }
  function toMin(t) { var p = String(t).split(':'); return +p[0] * 60 + +p[1]; }
  function toTime(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function niceTime(t) { var m = typeof t === 'number' ? t : toMin(t), h = Math.floor(m / 60), mm = m % 60; return ((h + 11) % 12 + 1) + (mm ? ':' + pad(mm) : '') + (h < 12 ? ' am' : ' pm'); }
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function niceDate(date, short) { var d = parts(date); return short ? DAYS[d.getUTCDay()].slice(0, 3) + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()].slice(0, 3) : DAYS[d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]; }

  /* ---------- storage ---------- */
  function read(key, fallback) { try { var v = storage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; } }
  function write(key, val) {
    try { storage.setItem(key, JSON.stringify(val)); storage.setItem(K.ping, String(clock())); return JSON.stringify(read(key, undefined)) === JSON.stringify(val); }
    catch (e) { return false; }
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------- settings ---------- */
  function settings() {
    var base = clone((seed && seed.settings) || {}), saved = read(K.settings, null);
    if (saved) Object.keys(saved).forEach(function (k) { base[k] = saved[k]; });
    return base;
  }
  function saveSettings(patch) {
    var s = settings(), errors = {};
    if (patch.rooms) Object.keys(patch.rooms).forEach(function (r) {
      var x = patch.rooms[r];
      if (!(Number.isInteger(x.seats) && x.seats >= 1 && x.seats <= 500)) errors['seats-' + r] = 'Seats must be a whole number from 1 to 500.';
      if (!(Number.isInteger(x.minutes) && x.minutes >= 30 && x.minutes <= 480)) errors['minutes-' + r] = 'Length of stay must be 30 to 480 minutes.';
    });
    if (patch.hours) Object.keys(patch.hours).forEach(function (d) {
      var h = patch.hours[d];
      if (h && !(h[0] >= 0 && h[1] <= 1440 && h[0] < h[1])) errors['hours-' + d] = 'Closing time must be after opening time.';
    });
    if (patch.closures) patch.closures.forEach(function (c) { if (!validDate(c.date)) errors.closures = 'Pick a valid date.'; });
    if (Object.keys(errors).length) return { ok: false, errors: errors };
    Object.keys(patch).forEach(function (k) { s[k] = patch[k]; });
    return write(K.settings, s) ? { ok: true, settings: s } : { ok: false, storage: true };
  }
  function closure(date, s) { s = s || settings(); return (s.closures || []).find(function (c) { return c.date === date; }) || null; }
  /** the times a guest may request on a date. Empty when the restaurant is closed. */
  function slots(date, s) {
    s = s || settings();
    if (!validDate(date) || closure(date, s)) return [];
    var h = s.hours[dow(date)]; if (!h) return [];
    var out = [], last = h[1] - (s.lastRequestBefore || 0), now = manila();
    for (var m = h[0]; m <= last; m += s.slotStep || 30) if (date > now.date || (date === now.date && m > now.minutes)) out.push(toTime(m));
    return out;
  }
  /** open or closed right now, on Manila time, honouring closed dates set on the desk */
  function openState(s) {
    s = s || settings(); var now = manila(), c = closure(now.date, s), h = s.hours[now.dow];
    if (c) return { open: false, text: 'Closed today' + (c.note ? ': ' + c.note : '') };
    if (!h) return { open: false, text: 'Closed today' };
    if (now.minutes < h[0]) return { open: false, text: 'Opens at ' + niceTime(h[0]) + ' today' };
    if (now.minutes >= h[1]) return { open: false, text: 'Closed for today' };
    return { open: true, text: 'Open now until ' + niceTime(h[1]) };
  }

  /* ---------- reservations ---------- */
  var STATUS = {
    pending: 'Awaiting confirmation', confirmed: 'Confirmed', alternative: 'Alternative proposed', declined: 'Declined',
    cancelled: 'Cancelled', seated: 'Seated', completed: 'Completed', noshow: 'No-show'
  };
  // what each status may become. Corrections (going back) are allowed and always leave a line in the history.
  var NEXT = {
    pending: ['confirmed', 'alternative', 'declined', 'cancelled'],
    alternative: ['confirmed', 'pending', 'declined', 'cancelled'],
    confirmed: ['seated', 'cancelled', 'noshow', 'pending'],
    seated: ['completed', 'confirmed'],
    completed: ['seated'],
    declined: ['pending'], cancelled: ['pending'], noshow: ['confirmed', 'seated']
  };
  var HOLDS = ['confirmed', 'seated'];                 // statuses that commit seats
  var COUNTED = ['confirmed', 'seated', 'completed'];   // statuses that count as covers for the day

  function all() { return read(K.res, []); }
  function get(ref) { return all().find(function (r) { return r.ref === ref; }) || null; }
  function saveAll(list) { return write(K.res, list); }
  function newRef(list) {
    var A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', ref;
    do { ref = 'HC-'; for (var i = 0; i < 5; i++) ref += A[Math.floor(Math.random() * A.length)]; } while (list.some(function (r) { return r.ref === ref; }));
    return ref;
  }
  function cleanPhone(p) { var d = String(p || '').replace(/[^\d+]/g, ''); if (/^\+639\d{9}$/.test(d)) return '0' + d.slice(3); if (/^639\d{9}$/.test(d)) return '0' + d.slice(2); return d; }
  function stamp(r, by, action, extra) { var h = Object.assign({ at: new Date(clock()).toISOString(), by: by, action: action }, extra || {}); r.history.push(h); r.updatedAt = h.at; }

  /** check a request before anything is saved. Returns {} when it is fine. */
  function validate(input, opts) {
    opts = opts || {}; var e = {}, s = settings();
    var party = Number(input.party);
    if (!Number.isInteger(party) || party < 1) e.party = 'Tell us how many guests.';
    else if (party > 200) e.party = 'For a group this large, please call us.';
    if (!validDate(input.date)) e.date = 'Choose a date.';
    else if (!opts.staff && input.date < today()) e.date = 'That date has passed.';
    else if (closure(input.date, s)) e.date = 'We are closed on ' + niceDate(input.date) + '. Please choose another day.';
    else if (!s.hours[dow(input.date)]) e.date = 'We are closed on that day of the week.';
    if (!e.date) {
      if (!/^\d{2}:\d{2}$/.test(input.time || '')) e.time = 'Choose a time.';
      else if (!opts.staff && slots(input.date, s).indexOf(input.time) < 0) e.time = 'That time is outside our hours for the day. Choose another.';
    }
    if (String(input.name || '').trim().length < 2) e.name = 'Enter the name for the reservation.';
    var ph = cleanPhone(input.phone);
    if (!/^09\d{9}$/.test(ph) && !(opts.staff && !ph)) e.phone = 'Enter a mobile number like 0917 123 4567.';
    if (input.room !== 'garden' && input.room !== 'cellar') e.room = 'Choose a room.';
    if (input.leaveBy && !/^\d{2}:\d{2}$/.test(input.leaveBy)) e.leaveBy = 'Enter a time, or leave this blank.';
    else if (input.leaveBy && !e.time && toMin(input.leaveBy) <= toMin(input.time)) e.leaveBy = 'This must be later than your arrival time.';
    return e;
  }

  /** save a request. The same submitKey never creates a second record, so a double tap is harmless. */
  function createRequest(input, opts) {
    opts = opts || {}; var errors = validate(input, opts);
    if (Object.keys(errors).length) return { ok: false, errors: errors };
    var list = all();
    if (input.submitKey) { var dup = list.find(function (r) { return r.submitKey === input.submitKey; }); if (dup) return { ok: true, reservation: dup, duplicate: true }; }
    var now = new Date(clock()).toISOString(), requests = [];
    // what the guest asked for. Each line waits for a yes or no from the restaurant.
    (input.saved || []).forEach(function (id) { var it = item(id); if (it) requests.push({ id: 'dish:' + id, type: 'dish', text: 'Thinking of ordering: ' + it.name, dish: id, decision: null }); });
    if (input.pairing) requests.push({ id: 'pairing', type: 'pairing', text: 'Asked about a wine pairing: ' + input.pairing, decision: null });
    if (input.leaveBy) requests.push({ id: 'timing', type: 'timing', text: 'Needs to leave by ' + niceTime(input.leaveBy), decision: null });
    (input.requirements || []).forEach(function (t, i) { requests.push({ id: 'req:' + i, type: 'requirement', text: t, decision: null }); });
    var r = {
      ref: newRef(list), kind: input.kind === 'private' ? 'private' : 'table', room: input.room, date: input.date, time: input.time, party: Number(input.party),
      name: String(input.name).trim(), phone: cleanPhone(input.phone), seating: input.seating || '', occasion: input.occasion || '', notes: String(input.notes || '').trim().slice(0, 600),
      budget: input.budget || null, requests: requests, status: opts.staff && input.status === 'confirmed' ? 'confirmed' : 'pending', alt: null,
      internal: '', comms: [], history: [], source: input.source || 'Website', sample: !!input.sample, submitKey: input.submitKey || null, createdAt: now, updatedAt: now
    };
    stamp(r, opts.staff ? 'staff' : 'guest', 'created', { to: r.status });
    list.push(r);
    if (!saveAll(list)) return { ok: false, storage: true };
    return { ok: true, reservation: get(r.ref) };       // read back: only then is it "received"
  }

  function span(r, s) { var m = toMin(r.time), len = (s.rooms[r.room] || {}).minutes || 90; return [m, m + len]; }
  function overlaps(a, b) { return a[0] < b[1] && b[0] < a[1]; }
  /** what is already committed, and what is only asked for, at a room, date and time */
  function capacity(q, list, s) {
    s = s || settings(); list = list || all(); var room = s.rooms[q.room] || { seats: 0, minutes: 90 }, mine = [toMin(q.time), toMin(q.time) + room.minutes];
    var out = { seats: room.seats, exclusive: !!room.exclusive, committed: 0, pending: 0, holders: [], asking: [] };
    list.forEach(function (r) {
      if (r.ref === q.ref || r.room !== q.room || r.date !== q.date || !overlaps(mine, span(r, s))) return;
      if (HOLDS.indexOf(r.status) >= 0) { out.committed += r.party; out.holders.push(r.ref); }
      else if (r.status === 'pending' || r.status === 'alternative') { out.pending += r.party; out.asking.push(r.ref); }
    });
    return out;
  }
  /** would confirming this reservation break a rule? */
  function conflicts(r, list, s) {
    s = s || settings(); var c = capacity(r, list, s), out = [];
    if (closure(r.date, s)) out.push({ hard: true, text: 'The restaurant is marked closed on ' + niceDate(r.date) + '.' });
    if (c.exclusive && c.holders.length) out.push({ hard: true, text: s.rooms[r.room].label + ' is already held at that time by ' + c.holders.join(', ') + '.' });
    else if (c.committed + r.party > c.seats) out.push({ hard: false, text: 'This would put ' + (c.committed + r.party) + ' guests in the ' + s.rooms[r.room].label + ' at once. The sample limit is ' + c.seats + '.' });
    return out;
  }

  function mutate(ref, fn) {
    var list = all(), r = list.find(function (x) { return x.ref === ref; });
    if (!r) return { ok: false, error: 'No reservation with that reference.' };
    var res = fn(r, list); if (res && res.ok === false) return res;
    if (!saveAll(list)) return { ok: false, storage: true };
    return { ok: true, reservation: get(ref) };
  }
  /** change the booking decision. This never contacts the guest: telling them is a separate, manual step. */
  function setStatus(ref, to, opts) {
    opts = opts || {};
    return mutate(ref, function (r, list) {
      if (!STATUS[to]) return { ok: false, error: 'Unknown status.' };
      if ((NEXT[r.status] || []).indexOf(to) < 0) return { ok: false, error: STATUS[r.status] + ' cannot change to ' + STATUS[to] + '.' };
      if (to === 'confirmed' && HOLDS.indexOf(r.status) < 0) {
        var c = conflicts(r, list), hard = c.filter(function (x) { return x.hard; });
        if (hard.length) return { ok: false, conflicts: c, hard: true };
        if (c.length && !opts.force) return { ok: false, conflicts: c, hard: false };
      }
      var from = r.status; r.status = to;
      if (to !== 'alternative') r.alt = null;
      stamp(r, opts.by || 'staff', 'status', { from: from, to: to, note: opts.note || '' });
    });
  }
  /** put the status back to what it was before the last change */
  function undoStatus(ref) {
    return mutate(ref, function (r) {
      var last = null; for (var i = r.history.length - 1; i >= 0; i--) if (r.history[i].action === 'status' && !r.history[i].undone) { last = r.history[i]; break; }
      if (!last) return { ok: false, error: 'Nothing to undo.' };
      last.undone = true; var from = r.status; r.status = last.from; if (r.status !== 'alternative') r.alt = null;
      stamp(r, 'staff', 'undo', { from: from, to: last.from });
    });
  }
  /** offer the guest a specific other date and time */
  function proposeAlternative(ref, alt, opts) {
    opts = opts || {};
    return mutate(ref, function (r) {
      if ((NEXT[r.status] || []).indexOf('alternative') < 0 && r.status !== 'alternative') return { ok: false, error: 'An alternative can only be offered while the request is open.' };
      var s = settings();
      if (!validDate(alt.date) || alt.date < today()) return { ok: false, error: 'Choose a date from today on.' };
      if (closure(alt.date, s) || !s.hours[dow(alt.date)]) return { ok: false, error: 'The restaurant is closed on that date.' };
      if (!/^\d{2}:\d{2}$/.test(alt.time || '')) return { ok: false, error: 'Choose a time.' };
      if (alt.date === r.date && alt.time === r.time) return { ok: false, error: 'That is the time the guest already asked for.' };
      var from = r.status; r.status = 'alternative'; r.alt = { date: alt.date, time: alt.time };
      stamp(r, opts.by || 'staff', 'status', { from: from, to: 'alternative', note: niceDate(alt.date, true) + ', ' + niceTime(alt.time) });
    });
  }
  /** the guest says yes to the alternative: the reservation moves to that time and is confirmed */
  function acceptAlternative(ref, opts) {
    opts = opts || {};
    return mutate(ref, function (r, list) {
      if (r.status !== 'alternative' || !r.alt) return { ok: false, error: 'There is no alternative to accept.' };
      var moved = Object.assign({}, r, { date: r.alt.date, time: r.alt.time }), c = conflicts(moved, list).filter(function (x) { return x.hard; });
      if (c.length) return { ok: false, conflicts: c, hard: true };
      r.date = r.alt.date; r.time = r.alt.time; r.alt = null; r.status = 'confirmed';
      stamp(r, opts.by || 'guest', 'status', { from: 'alternative', to: 'confirmed', note: 'Alternative accepted' });
    });
  }
  /** staff say yes or no to one thing the guest asked for. A sold-out dish cannot be accepted. */
  function decide(ref, id, decision) {
    return mutate(ref, function (r) {
      var q = r.requests.find(function (x) { return x.id === id; });
      if (!q) return { ok: false, error: 'That request is not on this reservation.' };
      if (decision === 'accepted' && q.type === 'dish') { var it = item(q.dish); if (!it || it.state !== 'published') return { ok: false, error: 'That dish is not on the menu right now.' }; if (it.soldOut) return { ok: false, error: it.name + ' is marked sold out, so it cannot be promised.' }; }
      q.decision = decision || null;
      stamp(r, 'staff', 'request', { note: q.text + ': ' + (decision || 'not decided') });
    });
  }
  /** how an accepted request reads to the guest. Only ever used for requests staff have accepted. */
  function agreedText(q) {
    if (q.type === 'dish') { var it = item(q.dish); return 'We will prepare ' + (it ? it.name : 'the dish you saved') + ' for your table'; }
    if (q.type === 'timing') return 'We will pace the meal so you can ' + q.text.replace(/^Needs to /, '');
    if (q.type === 'pairing') return 'We will talk you through wine options at the table';
    return 'Agreed: ' + q.text;
  }
  function agreed(r) { return (r.requests || []).filter(function (q) { return q.decision === 'accepted'; }); }
  function setInternal(ref, text) { return mutate(ref, function (r) { r.internal = String(text || '').slice(0, 1000); r.updatedAt = new Date(clock()).toISOString(); }); }
  /** record a manual contact. outcome: 'prepared' (composer opened or text copied), 'marked-sent' (staff say they sent it), 'called'.
      There is no 'delivered': nothing here can know that. */
  function logComm(ref, entry) {
    return mutate(ref, function (r) {
      if (['prepared', 'marked-sent', 'called'].indexOf(entry.outcome) < 0) return { ok: false, error: 'Unknown outcome.' };
      r.comms.push({ at: new Date(clock()).toISOString(), channel: entry.channel, about: entry.about || r.status, outcome: entry.outcome });
      r.updatedAt = new Date(clock()).toISOString();
    });
  }
  /** has the guest been told about the current decision? Only ever "no", "prepared" or "staff say sent". */
  function told(r) {
    var since = ''; for (var i = r.history.length - 1; i >= 0; i--) if (r.history[i].action === 'status' || r.history[i].action === 'undo') { since = r.history[i].at; break; }
    var c = r.comms.filter(function (x) { return x.at >= since; });
    if (c.some(function (x) { return x.outcome === 'marked-sent' || x.outcome === 'called'; })) return 'marked-sent';
    return c.length ? 'prepared' : 'none';
  }

  /** the day's numbers. Every figure has one meaning:
      awaitingReview   requests nobody has answered yet, from `date` onwards
      overdue          unanswered requests whose date has already passed
      awaitingGuest    alternatives offered, waiting for the guest
      confirmedToday   reservations on `date` that are confirmed and not yet arrived
      coversToday      guests on `date` in confirmed, seated or completed reservations
      seatedNow        guests on `date` currently at the table
      privateOpen      private-dining inquiries still open, any date
      doneToday / lostToday   completed, and cancelled + declined + no-show, on `date` */
  function counts(date, list) {
    date = date || today(); list = list || all();
    var c = { date: date, awaitingReview: 0, overdue: 0, awaitingGuest: 0, confirmedToday: 0, coversToday: 0, seatedNow: 0, privateOpen: 0, doneToday: 0, lostToday: 0, pendingCoversToday: 0 };
    list.forEach(function (r) {
      var open = r.status === 'pending' || r.status === 'alternative';
      if (r.status === 'pending') { if (r.date >= date) c.awaitingReview++; else c.overdue++; }
      if (r.status === 'alternative') c.awaitingGuest++;
      if (r.kind === 'private' && open) c.privateOpen++;
      if (r.date !== date) return;
      if (r.status === 'confirmed') c.confirmedToday++;
      if (COUNTED.indexOf(r.status) >= 0) c.coversToday += r.party;
      if (r.status === 'seated') c.seatedNow += r.party;
      if (r.status === 'completed') c.doneToday++;
      if (['cancelled', 'declined', 'noshow'].indexOf(r.status) >= 0) c.lostToday++;
      if (open) c.pendingCoversToday += r.party;
    });
    return c;
  }
  /** the earliest confirmed party today that has not been seated. A late party stays here until staff seat it or mark a no-show. */
  function arrivingNext(list) {
    var now = manila(); list = list || all();
    return list.filter(function (r) { return r.date === now.date && r.status === 'confirmed'; }).sort(function (a, b) { return a.time < b.time ? -1 : 1; })[0] || null;
  }
  function search(q, list) {
    list = list || all(); q = String(q || '').trim().toLowerCase(); if (!q) return list;
    var digits = q.replace(/\D/g, '');
    return list.filter(function (r) { return r.name.toLowerCase().indexOf(q) >= 0 || r.ref.toLowerCase().indexOf(q) >= 0 || (digits.length >= 4 && r.phone.indexOf(digits) >= 0); });
  }

  /* ---------- menu ---------- */
  function norm(it) { return Object.assign({ desc: '', price: null, img: '', photo: '', pos: '50% 50%', state: 'published', soldOut: false, signature: false, serves: '', diet: [], unconfirmed: false }, it); }
  function menu() { var saved = read(K.menu, null); return (saved || (seed && seed.menu) || []).map(norm); }
  function item(id) { return menu().find(function (x) { return x.id === id; }) || null; }
  function publicMenu() { return menu().filter(function (x) { return x.state === 'published'; }); }
  function priceText(it) { return it.price == null ? 'Ask for today\u2019s price' : '\u20b1' + Number(it.price).toLocaleString('en-PH'); }
  function validateItem(it) {
    var e = {}, cats = ((seed && seed.cats) || []).map(function (c) { return c[0]; });
    if (String(it.name || '').trim().length < 2) e.name = 'Give the dish a name.';
    if (cats.length && cats.indexOf(it.cat) < 0) e.cat = 'Choose a category.';
    if (it.price !== null && it.price !== '' && it.price !== undefined) {
      var p = Number(it.price);
      if (!isFinite(p) || p <= 0) e.price = 'Enter a price above zero, or leave it blank.';
      else if (p > 100000) e.price = 'That price looks too high. Check the number.';
      else if (Math.round(p * 100) !== p * 100) e.price = 'Use at most two decimal places.';
    }
    if (['published', 'hidden', 'archived'].indexOf(it.state || 'published') < 0) e.state = 'Choose where this dish appears.';
    if (String(it.desc || '').length > 160) e.desc = 'Keep the description under 160 characters.';
    return e;
  }
  /** save one dish, all at once. The menu as it was is kept so the change can be undone. */
  function saveItem(it) {
    var e = validateItem(it); if (Object.keys(e).length) return { ok: false, errors: e };
    var list = menu(), before = clone(list), clean = norm(it);
    clean.name = String(clean.name).trim(); clean.desc = String(clean.desc || '').trim();
    clean.price = (it.price === null || it.price === '' || it.price === undefined) ? null : Number(it.price);
    if (!clean.id) { var base = clean.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'dish', id = base, n = 2; while (list.some(function (x) { return x.id === id; })) id = base + '-' + n++; clean.id = id; }
    var i = list.findIndex(function (x) { return x.id === clean.id; });
    if (i >= 0) list[i] = clean; else list.push(clean);
    if (!write(K.menu, list)) return { ok: false, storage: true };
    write(K.menuPrev, before);
    return { ok: true, item: item(clean.id) };
  }
  function undoMenu() { var prev = read(K.menuPrev, null); if (!prev) return { ok: false, error: 'Nothing to undo.' }; var now = menu(); if (!write(K.menu, prev)) return { ok: false, storage: true }; write(K.menuPrev, now); return { ok: true }; }
  function canUndoMenu() { return !!read(K.menuPrev, null); }

  /* ---------- sample data and reset ---------- */
  function reset() { try { Object.keys(K).forEach(function (k) { storage.removeItem(K[k]); }); storage.removeItem('hc3:mine'); storage.removeItem('hc3:saved'); storage.setItem(K.ping, String(clock())); return true; } catch (e) { return false; } }
  /** invented guests on fictional 555 numbers, placed around today so every part of the desk has something to show */
  function loadSamples() {
    var t = today(), made = [];
    function add(o, then) { var r = createRequest(Object.assign({ sample: true, room: 'garden', kind: 'table' }, o), { staff: true }); if (r.ok) { made.push(r.reservation.ref); if (then) then(r.reservation.ref); } }
    add({ name: 'Bea Villareal', phone: '09175550142', date: t, time: '12:00', party: 4, seating: 'By the window if possible' }, function (ref) { setStatus(ref, 'confirmed'); setStatus(ref, 'seated'); setStatus(ref, 'completed'); });
    add({ name: 'Paolo Yap', phone: '09185550177', date: t, time: '18:00', party: 2, occasion: 'Anniversary', saved: ['paella-negra', 'steak'], pairing: 'A bold, structured red, with the Steak' }, function (ref) { setStatus(ref, 'confirmed'); logComm(ref, { channel: 'sms', outcome: 'marked-sent' }); });
    add({ name: 'Liza Gabutan', phone: '09205550113', date: t, time: '19:00', party: 6, notes: 'One guest uses a wheelchair.', leaveBy: '20:30' }, function (ref) { setStatus(ref, 'confirmed'); });
    add({ name: 'Marco Sy', phone: '09175550188', date: t, time: '19:30', party: 3, saved: ['calamari'] });
    add({ name: 'Trina Alcoseba', phone: '09285550121', date: t, time: '18:30', party: 10, room: 'cellar', kind: 'private', occasion: 'Birthday', budget: { mode: 'range', perHead: 1250 }, requirements: ['We may bring a cake', 'We would like to talk about wine for the table'] });
    add({ name: 'Jun Cabahug', phone: '09165550135', date: addDays(t, 1), time: '12:30', party: 5 });
    add({ name: 'Carmela Tan', phone: '09175550109', date: addDays(t, 2), time: '19:00', party: 12, room: 'cellar', kind: 'private', occasion: 'Team dinner', budget: { mode: 'help' }, requirements: ['Someone in the group has a dietary need'] }, function (ref) { setStatus(ref, 'confirmed'); });
    add({ name: 'Ana Reyes', phone: '09195550164', date: addDays(t, 2), time: '19:30', party: 8, room: 'cellar', kind: 'private', occasion: 'Family reunion', budget: { mode: 'range', perHead: 1500 } });
    add({ name: 'Rico Dela Cruz', phone: '09175550156', date: addDays(t, 3), time: '11:30', party: 2 }, function (ref) { proposeAlternative(ref, { date: addDays(t, 3), time: '13:00' }); });
    return made;
  }

  function subscribe(fn) { if (root.addEventListener) root.addEventListener('storage', function (e) { if (!e.key || e.key.indexOf('hc3:') === 0) fn(); }); }

  return {
    // test hooks
    _use: function (st, sd, ck) { storage = st; if (sd) seed = sd; if (ck) clock = ck; },
    K: K, STATUS: STATUS, NEXT: NEXT, manila: manila, today: today, addDays: addDays, dow: dow, toMin: toMin, toTime: toTime, niceTime: niceTime, niceDate: niceDate, validDate: validDate, cleanPhone: cleanPhone,
    settings: settings, saveSettings: saveSettings, closure: closure, slots: slots, openState: openState,
    all: all, get: get, validate: validate, createRequest: createRequest, capacity: capacity, conflicts: conflicts, setStatus: setStatus, undoStatus: undoStatus,
    proposeAlternative: proposeAlternative, acceptAlternative: acceptAlternative, decide: decide, agreed: agreed, agreedText: agreedText, setInternal: setInternal, logComm: logComm, told: told,
    counts: counts, arrivingNext: arrivingNext, search: search,
    menu: menu, item: item, publicMenu: publicMenu, priceText: priceText, validateItem: validateItem, saveItem: saveItem, undoMenu: undoMenu, canUndoMenu: canUndoMenu,
    reset: reset, loadSamples: loadSamples, subscribe: subscribe
  };
});
