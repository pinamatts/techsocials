/* TechSocials portfolio: menu, system tabs, contact message, concept filters. No libraries. */
(function () {
  var MESSENGER = 'https://www.messenger.com/t/61596092735265', SMS = '+639989919318';
  var $ = function (id) { return document.getElementById(id); };
  var toastEl = $('toast'), tt;
  function toast(m) { if (!toastEl) return; toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove('on'); }, 2800); }

  /* Copy text. Calls done(true) only when the browser confirms the copy. */
  function copy(text, done) {
    function fallback() {
      var ok = false, a = document.createElement('textarea');
      a.value = text; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0';
      document.body.appendChild(a); a.select();
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      a.remove(); done(ok);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
    else fallback();
  }

  /* phone menu */
  var menu = $('menu'), nav = $('nav');
  if (menu && nav) {
    var setMenu = function (open) { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open ? 'true' : 'false'); };
    menu.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });
  }

  /* phones: three live sites first, the rest on request */
  var mg = $('mgrid'), mm = $('mmore');
  if (mg && mm && mg.children.length > 4) {
    mg.classList.add('cut'); mm.hidden = false;
    var mb = mm.firstElementChild; mb.textContent = 'Show ' + (mg.children.length - 3) + ' more live sites';
    mb.addEventListener('click', function () { mg.classList.remove('cut'); mm.hidden = true; mg.children[3].focus({ preventScroll: true }); });
  }

  /* system tabs */
  var tabs = [].slice.call(document.querySelectorAll('[role=tab]'));
  function pick(t, focus) {
    tabs.forEach(function (b) {
      var on = b === t, p = $(b.getAttribute('aria-controls'));
      b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1;
      if (on) p.removeAttribute('data-off'); else p.setAttribute('data-off', '');
    });
    if (focus) t.focus();
  }
  tabs.forEach(function (b, i) {
    b.tabIndex = i ? -1 : 0;
    b.addEventListener('click', function () { pick(b); });
    b.addEventListener('keydown', function (e) {
      var to = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
      if (to === null) return; e.preventDefault(); pick(tabs[(to + tabs.length) % tabs.length], true);
    });
  });
  /* links like #sys-drinks open that system's tab */
  var sysHash = function () {
    var m = /^#sys-([a-z0-9-]+)$/.exec(location.hash), t = m && $('tab-' + m[1]);
    if (!t) return; pick(t); t.parentNode.scrollIntoView({ block: 'start' });
  };
  if (tabs.length) {
    window.addEventListener('hashchange', sysHash); sysHash();
    if (document.readyState !== 'complete') window.addEventListener('load', sysHash);
  }

  /* contact: the page writes a message. The visitor sends it from their own Messenger or text app. */
  var form = $('form');
  if (form) {
    var nameEl = $('f-name'), err = $('f-err'), box = $('preview'), out = $('f-msg'), state = $('f-state'), openM = $('f-open');
    var message = function () {
      var name = nameEl.value.trim(), link = $('f-link').value.trim(), more = $('f-more').value.trim();
      return 'Hi TechSocials. This is ' + name + '. ' + $('f-need').value + '.' + (link ? '\nPage or contact: ' + link : '') + (more ? '\n' + more : '');
    };
    var valid = function () {
      if (nameEl.value.trim()) { err.textContent = ''; nameEl.removeAttribute('aria-invalid'); return true; }
      err.textContent = 'Please type your business name.'; nameEl.setAttribute('aria-invalid', 'true'); nameEl.focus(); return false;
    };
    var doCopy = function () {
      copy(out.value, function (ok) {
        state.textContent = ok ? 'Copied. Now open Messenger, paste it and press send.' : 'Copying did not work on this device. Select the message above and copy it by hand.';
        if (!ok) { out.focus(); out.select(); }
      });
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var via = (e.submitter && e.submitter.dataset.via) || 'messenger';
      if (!valid()) return;
      out.value = message(); box.hidden = false;
      if (via === 'sms') {
        state.textContent = 'Your text app should open with this message. Nothing is sent until you press send there.';
        location.href = 'sms:' + SMS + '?&body=' + encodeURIComponent(out.value);
      } else { doCopy(); }
      box.scrollIntoView({ block: 'nearest' });
    });
    $('f-copy').addEventListener('click', doCopy);
    openM.href = MESSENGER;
    nameEl.addEventListener('input', function () { if (nameEl.value.trim()) { err.textContent = ''; nameEl.removeAttribute('aria-invalid'); } });
  }

  /* concept library filters (concepts page) */
  var grid = $('grid'), filters = $('filters');
  if (grid && filters) {
    var NAMES = JSON.parse(grid.dataset.names), cards = [].slice.call(grid.children), shead = $('shead'), cur = 'all';
    var apply = function (f) {
      if (f !== 'all' && !NAMES[f]) f = 'all'; cur = f; var n = 0;
      cards.forEach(function (c) { var on = f === 'all' || c.dataset.cat === f; c.hidden = !on; if (on) n++; });
      [].forEach.call(filters.children, function (b) { b.setAttribute('aria-pressed', b.dataset.f === f ? 'true' : 'false'); });
      shead.textContent = f === 'all' ? 'All ' + cards.length + ' concepts' : NAMES[f] + ': ' + n + (n === 1 ? ' concept' : ' concepts');
    };
    var fromHash = function () { var m = /^#for-([a-z]+)$/.exec(location.hash); apply(m ? m[1] : 'all'); };
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; apply(b.dataset.f);
      history.replaceState(null, '', b.dataset.f === 'all' ? location.pathname : '#for-' + b.dataset.f);
    });
    window.addEventListener('hashchange', fromHash); fromHash();
    $('copy').addEventListener('click', function () {
      var u = location.origin + location.pathname + (cur === 'all' ? '' : '#for-' + cur);
      copy(u, function (ok) { toast(ok ? (cur === 'all' ? 'Link to all concepts copied' : 'Link to ' + NAMES[cur].toLowerCase() + ' copied') : 'Could not copy. The address is in your browser bar.'); });
    });
  }
})();
