/* Floating "Chat on Facebook" button. TechSocials standard for every site whose business has a Facebook Page.

   Add one line before </body>:
     <script src="fbchat.js" data-page="PAGE_USERNAME_OR_ID" data-name="Business name" defer></script>

   data-page       the Page's username (facebook.com/<username>) or its numeric id. Required.
   data-name       business name, read out by screen readers.
   data-label      desktop label. Default "Chat on Facebook".
   data-compact    round icon only, for pages whose first screen has a control in the bottom corner.
   data-side       "left" to sit bottom-left. Default right.
   data-hide-over  CSS selectors (comma separated); the button steps aside while it would sit on top of
                   any of them, e.g. a booking bar or a checkout button on the first screen.

   It opens www.messenger.com/t/<page>, not m.me: some office networks block m.me.
   The label shows on the first screen and folds down to the round icon once the visitor scrolls
   (it opens again on hover or keyboard focus).
   It lifts itself above any bar pinned to the bottom of the screen and hides under full-screen menus,
   drawers and pop-ups. On the first screen it never sits on a button, field or link: it folds to the
   icon, and if that still covers one it waits for the first scroll. */
(function () {
  var s = document.currentScript;
  if (!s || window.__fbchat) return;
  var page = (s.getAttribute('data-page') || '').trim();
  if (!page) return;
  window.__fbchat = true;

  var name = s.getAttribute('data-name') || '';
  var label = s.getAttribute('data-label') || 'Chat on Facebook';
  var left = s.getAttribute('data-side') === 'left';
  var hideOver = s.getAttribute('data-hide-over') || '';
  var compact = s.hasAttribute('data-compact');
  var GAP = 16, LIFT_GAP = 12;

  var host = document.createElement('div');
  host.id = 'fbchat';
  var hs = host.style;
  hs.setProperty('position', 'fixed', 'important');
  hs.setProperty(left ? 'left' : 'right', 'max(' + GAP + 'px, env(safe-area-inset-' + (left ? 'left' : 'right') + '))', 'important');
  hs.setProperty('bottom', 'calc(' + GAP + 'px + env(safe-area-inset-bottom) + var(--fbchat-lift, 0px))', 'important');
  hs.setProperty('z-index', '9990', 'important');
  hs.setProperty('margin', '0', 'important');
  hs.setProperty('padding', '0', 'important');
  hs.setProperty('width', 'auto', 'important');
  hs.setProperty('height', 'auto', 'important');
  hs.setProperty('transition', 'bottom .25s ease');

  var root = host.attachShadow({ mode: 'open' });
  root.innerHTML =
    '<style>' +
    ':host{display:block}' +
    'a{box-sizing:border-box;display:inline-flex;align-items:center;height:56px;min-width:56px;padding:0 14px;border-radius:28px;' +
    'background:#0866FF;color:#fff;font:600 15px/1 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;letter-spacing:0;' +
    'text-decoration:none;white-space:nowrap;-webkit-tap-highlight-color:transparent;' +
    'box-shadow:0 1px 2px rgba(0,0,0,.18),0 8px 24px rgba(8,40,110,.28);' +
    'transition:opacity .25s ease,transform .25s ease,background-color .15s ease,visibility .25s}' +
    'a:hover{background:#0757D8}' +
    'a:active{transform:scale(.97)}' +
    'a:focus-visible{outline:3px solid #fff;outline-offset:0;box-shadow:0 0 0 6px #0866FF,0 8px 24px rgba(8,40,110,.28)}' +
    'a.off{opacity:0;visibility:hidden;transform:translateY(12px);pointer-events:none}' +
    'svg{width:28px;height:28px;flex:none;display:block}' +
    'span{display:block;overflow:hidden;max-width:0;opacity:0;margin:0;transition:max-width .3s ease,opacity .2s ease,margin .3s ease}' +
    'a.wide span,a:hover span,a:focus-visible span{max-width:180px;opacity:1;margin:0 8px 0 10px}' +
    '@media (max-width:860px){a span,a.wide span,a:hover span,a:focus-visible span{position:absolute;width:1px;height:1px;max-width:1px;margin:0;clip-path:inset(50%)}}' +
    '@media (prefers-reduced-motion:reduce){a,span{transition:none}}' +
    '@media print{:host{display:none!important}}' +
    '</style>' +
    '<a class="off' + (compact ? '' : ' wide') + '" target="_blank" rel="noopener">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M.001 11.639C.001 4.949 5.241 0 12.001 0S24 4.95 24 11.639c0 6.689-5.24 11.638-12 11.638-1.21 0-2.38-.16-3.47-.46a.96.96 0 0 0-.64.05l-2.39 1.05a.96.96 0 0 1-1.35-.85l-.07-2.14a.97.97 0 0 0-.32-.68A11.39 11.389 0 0 1 .002 11.64zm8.32-2.19l-3.52 5.6c-.35.53.32 1.139.82.75l3.79-2.87c.26-.2.6-.2.87 0l2.8 2.1c.84.63 2.04.4 2.6-.48l3.52-5.6c.35-.53-.32-1.13-.82-.75l-3.79 2.87c-.25.2-.6.2-.86 0l-2.8-2.1a1.8 1.8 0 0 0-2.61.48z"/></svg>' +
    '<span></span></a>';
  var a = root.querySelector('a');
  a.href = 'https://www.messenger.com/t/' + encodeURIComponent(page);
  a.setAttribute('aria-label', 'Chat with ' + (name || 'us') + ' on Facebook Messenger (opens in a new tab)');
  root.querySelector('span').textContent = label;

  var covered = false;   // the button would sit on top of a data-hide-over target
  var blocked = false;   // a full-screen layer sits where the button would be
  var lastLift = -1;

  function fixedOver(x, y) {
    // The element painted on top at this point, if it (or an ancestor) is pinned to the screen.
    var stack = document.elementsFromPoint(x, y), el = null;
    for (var i = 0; i < stack.length; i++) { if (stack[i] !== host) { el = stack[i]; break; } }
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      var cs = getComputedStyle(el);
      if (cs.position === 'fixed') return el;
      if (cs.position === 'sticky' && cs.bottom !== 'auto' &&
          Math.abs(innerHeight - parseFloat(cs.bottom) - el.getBoundingClientRect().bottom) < 3) return el;   // stuck to the bottom
    }
    return null;
  }

  var CONTROLS = 'a[href],button,input,select,textarea,label,summary,[role="button"]';
  function controlUnder(x0, y0, w, h) {
    // A button, field or text link under the spot (whole-card links are ignored: covering a corner of one is harmless).
    var nx = Math.max(2, Math.ceil(w / 48)), ny = 3;
    for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++) {
      var stack = document.elementsFromPoint(x0 + 4 + (w - 8) * i / (nx - 1), y0 + 4 + (h - 8) * j / (ny - 1)), el = null;
      for (var k = 0; k < stack.length; k++) { if (stack[k] !== host) { el = stack[k]; break; } }
      var c = el && el.closest && el.closest(CONTROLS);
      if (c && c.getBoundingClientRect().height <= 96) return true;
    }
    return false;
  }

  function place() {
    var vw = document.documentElement.clientWidth, vh = innerHeight, h = 56, lift = 0;
    var wide = !compact && scrollY < 320;                             // label on the first screen, icon after
    var w = wide && vw > 860 ? 206 : 56;
    var X = function (w) { return left ? GAP : vw - GAP - w; };
    blocked = false; covered = false;
    for (var pass = 0; pass < 4; pass++) {
      var x0 = X(w), y1 = vh - GAP - lift, y0 = y1 - h;
      var pts = [[x0 + w / 2, y0 + h / 2], [x0 + 4, y0 + 4], [x0 + w - 4, y0 + 4], [x0 + 4, y1 - 4], [x0 + w - 4, y1 - 4]];
      var hit = null;
      for (var i = 0; i < pts.length && !hit; i++) hit = fixedOver(pts[i][0], pts[i][1]);
      if (!hit) break;
      var r = hit.getBoundingClientRect();
      if (r.height >= vh * 0.5) { blocked = true; break; }          // menu, drawer, pop-up
      lift = Math.max(lift + 8, vh - r.top + LIFT_GAP - GAP);        // sit just above the bar
      if (lift > vh * 0.45) { blocked = true; break; }
    }
    if (!blocked) {
      var fy1 = vh - GAP - lift, fy0 = fy1 - h;
      if (scrollY < 120) {                                            // first screen: never sit on a control
        if (w > 56 && controlUnder(X(w), fy0, w, h)) { wide = false; w = 56; }   // fold to the icon first
        covered = controlUnder(X(w), fy0, w, h);                                 // still on one: wait for the first scroll
      }
      if (hideOver && !covered) {
        var fx0 = X(w), els;
        try { els = document.querySelectorAll(hideOver); } catch (e) { els = []; }
        for (var k = 0; k < els.length && !covered; k++) {
          var q = els[k].getBoundingClientRect();
          covered = q.width > 0 && q.height > 0 && q.left < fx0 + w + 8 && q.right > fx0 - 8 && q.top < fy1 + 8 && q.bottom > fy0 - 8;
        }
      }
      if (lift !== lastLift) { lastLift = lift; host.style.setProperty('--fbchat-lift', lift + 'px'); }
    }
    a.classList.toggle('wide', wide);
    a.classList.toggle('off', blocked || covered);
  }

  var t = 0;
  function soon() { if (!t) t = setTimeout(function () { t = 0; place(); }, 120); }

  function start() {
    document.body.appendChild(host);
    addEventListener('scroll', soon, { passive: true });
    addEventListener('resize', soon);
    document.addEventListener('click', function () { setTimeout(place, 350); }, true);
    document.addEventListener('keyup', function (e) { if (e.key === 'Escape') setTimeout(place, 350); });
    new MutationObserver(soon).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'open', 'style', 'aria-hidden'] });
    setTimeout(place, 300);
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
