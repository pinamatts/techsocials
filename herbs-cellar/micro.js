/* micro.js: small hover and tap behaviours for buttons and links. One file, no dependencies.

   <script src="micro.js" defer></script>

   Mark an element:      data-mi="arrow"      arrow relay: the arrow leaves right, its twin arrives from the left
                         data-mi="tilt"       lift and tilt: the arrow turns up, for links that open elsewhere
                         data-mi="roll"       letter roll: each letter rolls up
                         data-mi="fill"       square fill: a small square grows to fill the button
                         data-mi="trace"      tracing line: the outline draws itself round
                         data-mi="brackets"   corner brackets close in
                         data-mi="pen"        pen underline: drawn from the left, leaves to the right
                         data-mi="plus"       plus becomes a cross while its control is open
                         data-mi="ring"       on a section: a cursor ring that opens over its buttons
   Several at once:      data-mi="arrow brackets"
   Or pick from the tag: <script src="micro.js" data-pen="nav a" data-arrow=".cta" defer></script>
   data-auto on the tag: relay arrows already typed in a label (→ ↗ ›), pen underline on plain menu links,
                         and a hop on the choice just picked.
   data-hop on the tag:  only the hop.
   From a script:        Micro.sent(button, "Sent")   the button resizes to a ticked "Sent"
                         Micro.hop(element)  Micro.scan(root)

   Colours follow the element (currentColor). Override per element with --mi-line, --mi-fill, --mi-fill-ink.
   Nothing moves for visitors who ask their device for reduced motion. */
(function () {
  "use strict";
  if (window.Micro) return;
  var me = document.currentScript, doc = document;
  var still = matchMedia("(prefers-reduced-motion: reduce)");
  var fine = matchMedia("(hover: hover) and (pointer: fine)");
  var TOKENS = ["arrow", "tilt", "roll", "fill", "trace", "brackets", "pen", "plus", "ring"];
  var NS = "http://www.w3.org/2000/svg";

  /* every "on" state is written once and applied to hover (where a mouse exists), keyboard focus and press */
  function on(host, inner, body) {
    var h = host.split(",").map(function (s) { return s.trim(); });
    var mk = function (st) { return h.map(function (s) { return s + st + (inner ? " " + inner : ""); }).join(","); };
    return "@media (hover:hover){" + mk(":hover") + "{" + body + "}}" + mk(":focus-visible") + "," + mk(":active") + "," + mk(".mi-on") + "{" + body + "}";
  }
  var A = "[data-mi~=arrow]", T = "[data-mi~=tilt]";
  var css = [
    ":root{--mi-ease:cubic-bezier(.2,.8,.2,1)}",
    ".mi-sr{position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}",

    /* 1 arrow relay, 5 lift and tilt */
    ".mi-arw{display:inline-grid;overflow:hidden;flex:none;vertical-align:-.14em;margin-inline-start:.5em;line-height:1}",
    ".mi-arw.mi-g{margin-inline-start:0}",
    ".mi-arw>*{grid-area:1/1}",
    ".mi-arw>svg{inline-size:1.05em;block-size:1.05em;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}",
    ".mi-arw>:nth-child(2){translate:-135% 0}",
    ".mi-arw.mi-up>:nth-child(2){translate:-135% 135%}",
    on(A, ".mi-arw>:first-child", "translate:135% 0"),
    on(A, ".mi-arw.mi-up>:first-child", "translate:135% -135%"),
    on(A, ".mi-arw>:nth-child(2)", "translate:0 0"),
    ".mi-arw.mi-t{overflow:visible}",
    on(T, ".mi-arw.mi-t>*", "rotate:-45deg;translate:.08em -.08em"),

    /* 2 letter roll */
    ".mi-r{white-space:pre-wrap}",
    ".mi-rw{display:inline-flex;overflow:hidden;vertical-align:bottom}",
    ".mi-rc{display:inline-block;position:relative;white-space:pre}",
    ".mi-rc::after{content:attr(data-c);position:absolute;inset-inline-start:0;inset-block-start:100%}",
    on("[data-mi~=roll]", ".mi-rc", "translate:0 -100%"),

    /* 3 square fill */
    "[data-mi~=fill]{position:relative;isolation:isolate;overflow:hidden;overflow:clip}",
    ".mi-sq{display:inline-block;flex:none;inline-size:.42em;block-size:.42em;margin-inline-end:.7em;vertical-align:.12em;position:relative}",
    ".mi-sq.mi-g{margin-inline-end:0}",
    ".mi-sq::before{content:\"\";position:absolute;inset:0;z-index:-1;background:var(--mi-fill,currentColor)}",
    on("[data-mi~=fill]:not(.mi-tight)", "", "color:var(--mi-fill-ink,#fff)!important;background-color:var(--mi-rest,transparent)!important"),
    on("[data-mi~=fill]:not(.mi-tight)", ".mi-sq::before", "scale:var(--mi-s,60)"),
    /* no room: the added arrow or square steps aside rather than wrap a row or squeeze a neighbour */
    ".mi-tight .mi-arw,.mi-tight .mi-sq,.mi-tight .mi-pm{display:none}",

    /* 4 tracing line */
    "[data-mi~=trace]{position:relative}",
    ".mi-trc{position:absolute;inset:0;inline-size:100%;block-size:100%;overflow:visible;pointer-events:none;fill:none}",
    ".mi-trc rect{stroke:var(--mi-line,currentColor);stroke-width:var(--mi-line-w,1.5px);vector-effect:non-scaling-stroke;stroke-dasharray:1;stroke-dashoffset:1}",
    on("[data-mi~=trace]", ".mi-trc rect", "stroke-dashoffset:0"),

    /* 6 brackets */
    "[data-mi~=brackets]{position:relative}",
    "[data-mi~=brackets]::after{content:\"\";position:absolute;inset:-10px;pointer-events:none;--c:linear-gradient(var(--mi-line,currentColor),var(--mi-line,currentColor));" +
      "background:var(--c) 0 0/11px 1px,var(--c) 0 0/1px 11px,var(--c) 100% 0/11px 1px,var(--c) 100% 0/1px 11px,var(--c) 0 100%/11px 1px,var(--c) 0 100%/1px 11px,var(--c) 100% 100%/11px 1px,var(--c) 100% 100%/1px 11px;background-repeat:no-repeat}",
    "@media (hover:hover){[data-mi~=brackets]:hover::after{inset:-5px}}[data-mi~=brackets]:focus-visible::after,[data-mi~=brackets]:active::after,[data-mi~=brackets].mi-on::after{inset:-5px}",

    /* 7 to Sent */
    ".mi-sent{overflow:hidden;white-space:nowrap;min-inline-size:0!important}",
    ".mi-chk{inline-size:1.05em;block-size:1.05em;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.16em;margin-inline-end:.45em}",
    ".mi-chk path{stroke-dasharray:1;stroke-dashoffset:0}",

    /* 9 plus to cross */
    ".mi-pm{position:relative;display:inline-block;flex:none;inline-size:.8em;block-size:.8em;margin-inline-start:.6em}",
    ".mi-pm.mi-g{margin-inline-start:0}",
    ".mi-pm::before,.mi-pm::after{content:\"\";position:absolute;inset:50% 0 auto 0;block-size:1.5px;margin-block-start:-.75px;background:currentColor}",
    ".mi-pm::after{rotate:90deg}",
    "[aria-expanded=true] .mi-pm,[aria-expanded=true]>.mi-pm,details[open]>summary .mi-pm{rotate:45deg}",

    /* 10 pen underline */
    "[data-mi~=pen]{background-image:linear-gradient(currentColor,currentColor);background-repeat:no-repeat;background-size:0 var(--mi-line-w,1px);background-position:100% 100%}",
    on("[data-mi~=pen]", "", "background-size:100% var(--mi-line-w,1px);background-position:0 100%"),

    /* 11 cursor ring */
    ".mi-ring{position:fixed;inset-block-start:0;inset-inline-start:0;z-index:2147483000;inline-size:26px;block-size:26px;margin:-13px 0 0 -13px;border:1px solid #fff;border-radius:50%;pointer-events:none;mix-blend-mode:difference;opacity:0;scale:.4}",
    ".mi-ring.in{opacity:1;scale:1}",
    ".mi-ring.open{scale:2.3;background:rgba(255,255,255,.14)}",

    /* movement only where the visitor has not asked for less of it */
    "@media (prefers-reduced-motion:no-preference){",
    ".mi-arw>*{transition:translate .45s var(--mi-ease),rotate .35s var(--mi-ease)}",
    ".mi-rc{transition:translate .5s var(--mi-ease);transition-delay:calc(var(--i,0)*16ms)}",
    ".mi-sq::before{transition:scale .5s var(--mi-ease)}",
    "[data-mi~=fill]{transition:color .3s ease .06s}",
    ".mi-trc rect{transition:stroke-dashoffset .75s var(--mi-ease)}",
    "[data-mi~=brackets]::after{transition:inset .35s var(--mi-ease)}",
    ".mi-sent{transition:inline-size .45s var(--mi-ease)}",
    ".mi-sent .mi-chk path{animation:mi-draw .4s .12s var(--mi-ease) backwards}",
    ".mi-pm{transition:rotate .35s var(--mi-ease)}",
    "[data-mi~=pen]{transition:background-size .4s var(--mi-ease)}",
    ".mi-ring{transition:opacity .25s ease,scale .35s var(--mi-ease),background .25s ease}",
    "}",
    "@keyframes mi-draw{from{stroke-dashoffset:1}}"
  ].join("\n");
  var style = doc.createElement("style");
  style.setAttribute("data-micro", "");
  style.textContent = css;
  (doc.head || doc.documentElement).appendChild(style);

  /* ---------- helpers ---------- */
  var has = function (el, t) { return (" " + (el.getAttribute("data-mi") || "") + " ").indexOf(" " + t + " ") > -1; };
  var add = function (el, t) { if (!has(el, t)) el.setAttribute("data-mi", ((el.getAttribute("data-mi") || "") + " " + t).trim()); };
  var done = function (el, t) { var k = "mi" + t; if (el.dataset[k]) return true; el.dataset[k] = "1"; return false; };
  var gapped = function (el) { var s = getComputedStyle(el); return /flex|grid/.test(s.display) && parseFloat(s.columnGap) > 0; };
  var clear = function (c) { return !c || c === "transparent" || /rgba?\([^)]*,\s*0\)$/.test(c) || /\/\s*0\)$/.test(c); };
  function ground(el) { for (var n = el; n && n.nodeType === 1; n = n.parentElement) { var c = getComputedStyle(n).backgroundColor; if (!clear(c)) return c; } return "#fff"; }
  function lum(c) { var m = (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(function (v) { v = v / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function arrowSvg(up) {
    var s = doc.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 16 16"); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
    var p = doc.createElementNS(NS, "path"); p.setAttribute("d", up ? "M4.5 11.5l7-7M5.5 4.5h6v6" : "M2.5 8h11M9 3.5 13.5 8 9 12.5"); s.appendChild(p); return s;
  }
  function lastText(el) {
    var w = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, last = null;
    while ((n = w.nextNode())) if (n.nodeValue.trim() && !n.parentElement.closest(".mi-sr,.mi-arw,.mi-rw")) last = n;
    return last;
  }

  /* An added arrow, square or plus may widen its own button, never re-flow what is around it. */
  var fitted = [];
  function snap(el) {
    var p = el.parentElement, out = [el.offsetHeight, p ? p.offsetHeight : 0];
    if (p) for (var i = 0; i < p.children.length && i < 12; i++) { var c = p.children[i]; out.push(c.offsetTop); if (c !== el) out.push(c.offsetWidth); }
    var g = p && p.parentElement; if (g) out.push(g.offsetHeight);
    return out.join(",");
  }
  function fit(el) {
    el.classList.add("mi-tight"); var a = snap(el);
    el.classList.remove("mi-tight"); if (snap(el) !== a) el.classList.add("mi-tight");
  }
  function fits(el) { if (fitted.indexOf(el) < 0) fitted.push(el); fit(el); }
  var refit = 0;
  addEventListener("resize", function () { clearTimeout(refit); refit = setTimeout(function () { fitted = fitted.filter(function (e) { return e.isConnected; }); fitted.forEach(fit); }, 180); });

  /* ---------- the behaviours that need a little markup ---------- */
  var GLYPH = /\s*([→➔➜⟶›»↗])\s*$/;
  function arrow(el, tilt) {
    if (done(el, "Arw")) return;
    var box = doc.createElement("span"); box.className = "mi-arw"; box.setAttribute("aria-hidden", "true");
    var t = lastText(el), m = t && GLYPH.exec(t.nodeValue);
    if (m) {                                   /* the label already ends in an arrow: relay that same glyph */
      t.nodeValue = t.nodeValue.slice(0, m.index);
      var up = m[1] === "↗";
      for (var i = 0; i < (tilt ? 1 : 2); i++) { var g = doc.createElement("span"); g.textContent = m[1]; box.appendChild(g); }
      if (up) box.classList.add("mi-up");
      t.parentNode.insertBefore(box, t.nextSibling);
    } else {
      var out = !tilt && el.target === "_blank";
      box.appendChild(arrowSvg(out)); if (!tilt) box.appendChild(arrowSvg(out));
      if (out) box.classList.add("mi-up");
      el.appendChild(box);
    }
    if (tilt) box.classList.add("mi-t");
    if (gapped(el)) box.classList.add("mi-g");
    fits(el);
  }
  function roll(el) {
    if (done(el, "Roll")) return;
    var nodes = [], w = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, i = 0;
    while ((n = w.nextNode())) if (n.nodeValue.trim() && !n.parentElement.closest(".mi-sr,.mi-arw,svg")) nodes.push(n);
    nodes.forEach(function (t) {
      var frag = doc.createElement("span"), sr = doc.createElement("span");   /* one wrapper, so a flex button's gap does not open up between the words */
      frag.className = "mi-r"; sr.className = "mi-sr"; sr.textContent = t.nodeValue; frag.appendChild(sr);
      t.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { var sp = doc.createElement("span"); sp.setAttribute("aria-hidden", "true"); sp.textContent = " "; frag.appendChild(sp); return; }
        var word = doc.createElement("span"); word.className = "mi-rw"; word.setAttribute("aria-hidden", "true");
        Array.from(part).forEach(function (ch) { var c = doc.createElement("span"); c.className = "mi-rc"; c.dataset.c = ch; c.textContent = ch; c.style.setProperty("--i", i++); word.appendChild(c); });
        frag.appendChild(word);
      });
      t.parentNode.replaceChild(frag, t);
    });
  }
  function fill(el) {
    if (done(el, "Fill")) return;
    var s = getComputedStyle(el), sq = doc.createElement("span");
    sq.className = "mi-sq"; sq.setAttribute("aria-hidden", "true");
    if (!el.style.getPropertyValue("--mi-fill")) el.style.setProperty("--mi-fill", s.color);
    if (!el.style.getPropertyValue("--mi-fill-ink")) { var g = ground(el); el.style.setProperty("--mi-fill-ink", ratio(g, s.color) >= 4.5 ? g : ratio("rgb(255,255,255)", s.color) >= ratio("rgb(17,17,17)", s.color) ? "#fff" : "#111"); }
    el.style.setProperty("--mi-rest", s.backgroundColor);
    el.insertBefore(sq, el.firstChild);
    if (gapped(el)) sq.classList.add("mi-g");
    var size = function () { var r = el.getBoundingClientRect(), q = sq.getBoundingClientRect().width || 6; el.style.setProperty("--mi-s", Math.ceil(2.3 * Math.max(r.width, r.height) / q)); };
    ["pointerenter", "focus", "touchstart"].forEach(function (ev) { el.addEventListener(ev, size, { passive: true }); });
    fits(el); size();
  }
  var RO = window.ResizeObserver ? new ResizeObserver(function (list) { list.forEach(function (e) { frame(e.target); }); }) : null;
  function frame(el) {
    var svg = el.querySelector(":scope > .mi-trc"); if (!svg) return;
    var w = el.offsetWidth, h = el.offsetHeight, r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, h / 2), rc = svg.firstChild;
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    rc.setAttribute("x", .75); rc.setAttribute("y", .75); rc.setAttribute("width", Math.max(w - 1.5, 0)); rc.setAttribute("height", Math.max(h - 1.5, 0)); rc.setAttribute("rx", r);
  }
  function trace(el) {
    if (done(el, "Trc")) return;
    var svg = doc.createElementNS(NS, "svg"), rc = doc.createElementNS(NS, "rect");
    svg.setAttribute("class", "mi-trc"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false"); svg.setAttribute("preserveAspectRatio", "none");
    rc.setAttribute("pathLength", "1"); svg.appendChild(rc); el.appendChild(svg);
    frame(el); if (RO) RO.observe(el);
  }
  function plus(el) {
    if (done(el, "Pm") || el.querySelector(".mi-pm")) return;
    var pm = doc.createElement("span"); pm.className = "mi-pm"; pm.setAttribute("aria-hidden", "true");
    if (el.getAttribute("data-mi-plus") === "start") el.insertBefore(pm, el.firstChild); else el.appendChild(pm);
    if (gapped(el)) pm.classList.add("mi-g");
    fits(el);
  }

  /* 8 selection hop */
  function hop(el) {
    if (!el || still.matches || !el.animate) return;
    el.animate([{ translate: "0 0" }, { translate: "0 -7px", offset: .38 }, { translate: "0 1px", offset: .78 }, { translate: "0 0" }], { duration: 420, easing: "cubic-bezier(.3,.7,.3,1)" });
  }
  function hopping() {
    doc.addEventListener("change", function (e) {
      var i = e.target;
      if (!i || !i.matches || !i.matches("input[type=radio],input[type=checkbox]") || !i.checked) return;
      var lab = i.closest("label") || (i.id && doc.querySelector('label[for="' + CSS.escape(i.id) + '"]'));
      hop(i.nextElementSibling && lab && lab.contains(i.nextElementSibling) ? i.nextElementSibling : lab);
    });
  }

  /* 7 to Sent: the button keeps its place and resizes to a ticked label. Resolves when it is back to normal. */
  function sent(btn, label, opt) {
    opt = opt || {};
    var hold = opt.hold == null ? 1700 : opt.hold, back = opt.revert !== false, before = btn.innerHTML;
    var from = btn.getBoundingClientRect().width;
    btn.style.inlineSize = from + "px"; btn.classList.add("mi-sent");
    var svg = doc.createElementNS(NS, "svg"), p = doc.createElementNS(NS, "path"), s = doc.createElement("span");
    svg.setAttribute("class", "mi-chk"); svg.setAttribute("viewBox", "0 0 16 16"); svg.setAttribute("aria-hidden", "true");
    p.setAttribute("d", "M3 8.6l3.2 3.2L13 4.8"); p.setAttribute("pathLength", "1"); svg.appendChild(p);
    s.textContent = label || "Sent";
    btn.textContent = ""; btn.appendChild(svg); btn.appendChild(s);
    btn.style.transition = "none"; btn.style.inlineSize = "auto";
    var to = btn.getBoundingClientRect().width;
    btn.style.inlineSize = from + "px"; void btn.offsetWidth; btn.style.transition = ""; btn.style.inlineSize = to + "px";
    return new Promise(function (res) {
      setTimeout(function () {
        if (!back) return res();
        btn.style.inlineSize = from + "px";
        setTimeout(function () { btn.innerHTML = before; btn.classList.remove("mi-sent"); btn.style.inlineSize = ""; ["Arw", "Roll", "Fill", "Trc", "Pm"].forEach(function (k) { delete btn.dataset["mi" + k]; }); scan(btn.parentNode || doc); res(); }, still.matches ? 0 : 460);
      }, hold);
    });
  }

  /* 11 cursor ring: only with a mouse, only inside sections marked data-mi="ring" */
  var ringOn = false;
  function ring() {
    if (ringOn || !fine.matches || still.matches) return; ringOn = true;
    var el = doc.createElement("div"); el.className = "mi-ring"; el.setAttribute("aria-hidden", "true"); doc.body.appendChild(el);
    var x = 0, y = 0, tx = 0, ty = 0, live = false, raf = 0;
    var tick = function () { x += (tx - x) * .22; y += (ty - y) * .22; el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)"; raf = live || Math.abs(tx - x) + Math.abs(ty - y) > .3 ? requestAnimationFrame(tick) : 0; };
    doc.addEventListener("pointermove", function (e) {
      if (e.pointerType && e.pointerType !== "mouse") return;
      var t = e.target && e.target.closest ? e.target : null, zone = t && t.closest("[data-mi~=ring]");
      tx = e.clientX; ty = e.clientY;
      if (zone && !live) { x = tx; y = ty; }
      live = !!zone;
      el.classList.toggle("in", live);
      el.classList.toggle("open", live && !!t.closest("a,button,[role=button]"));
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
    doc.addEventListener("pointerleave", function () { live = false; el.classList.remove("in", "open"); });
    addEventListener("scroll", function () { if (live) { live = false; el.classList.remove("in", "open"); } }, { passive: true });
  }

  /* data-auto: only what is safe on a page this file has never seen */
  function auto(root) {
    root.querySelectorAll("a,button").forEach(function (el) {
      if (el.hasAttribute("data-mi") || el.closest("[data-mi-off]")) return;
      var t = lastText(el);
      if (t && GLYPH.test(t.nodeValue) && t.nodeValue.replace(GLYPH, "").trim()) add(el, "arrow");
    });
    root.querySelectorAll("nav a, footer a").forEach(function (el) {
      if (el.hasAttribute("data-mi") || el.closest("[data-mi-off]") || el.children.length) return;
      var s = getComputedStyle(el);
      if (s.textDecorationLine !== "none" || !clear(s.backgroundColor) || s.backgroundImage !== "none") return;
      if (parseFloat(s.borderTopWidth) + parseFloat(s.borderBottomWidth) + parseFloat(s.borderLeftWidth) > 0) return;
      if (parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) > 6) return;                              /* a pill or button, not a text link */
      var r = doc.createRange(); r.selectNodeContents(el);
      if (el.getBoundingClientRect().width > r.getBoundingClientRect().width + 8) return;                  /* a full-width row would underline its whole width */
      if (getComputedStyle(el, "::after").content !== "none" || getComputedStyle(el, "::before").content !== "none") return;
      add(el, "pen");
    });
  }

  function scan(root) {
    root = root && root.querySelectorAll ? root : doc;
    if (me) TOKENS.forEach(function (t) { var sel = me.getAttribute("data-" + t); if (sel) try { root.querySelectorAll(sel).forEach(function (el) { add(el, t); }); } catch (e) {} });
    if (me && me.hasAttribute("data-auto")) auto(root);
    var each = function (t, fn) { root.querySelectorAll("[data-mi~=" + t + "]").forEach(fn); };
    each("roll", roll);
    each("fill", fill);
    each("arrow", function (el) { arrow(el, false); });
    each("tilt", function (el) { arrow(el, true); });
    each("plus", plus);
    each("trace", trace);
    if (root.querySelector("[data-mi~=ring]")) ring();
  }

  /* a tap has no hover: hold the "on" state for a moment so the behaviour is seen on a phone */
  doc.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "mouse") return;
    var el = e.target.closest && e.target.closest("[data-mi]"); if (!el || has(el, "ring")) return;
    el.classList.add("mi-on"); setTimeout(function () { el.classList.remove("mi-on"); }, 650);
  }, { passive: true });

  window.Micro = { scan: scan, sent: sent, hop: hop, version: "1.0" };
  var start = function () {
    scan(doc);
    if (me && (me.hasAttribute("data-auto") || me.hasAttribute("data-hop"))) hopping();
    if (window.MutationObserver) {
      var due = 0;
      new MutationObserver(function (ms) {
        if (due) return;
        for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length && !(ms[i].target.closest && ms[i].target.closest(".mi-arw,.mi-rw,.mi-trc,.mi-sent"))) { due = setTimeout(function () { due = 0; scan(doc); }, 120); return; }
      }).observe(doc.body, { childList: true, subtree: true });
    }
  };
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();
})();
