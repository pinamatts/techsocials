/* Herbs & Cellar home page motion.
   1. Reels: the restaurant's own silent reel loops. They load only when on screen and only on the
      screen sizes that show them, pause off screen, and stay still for visitors who ask for reduced
      motion until they press "Play the videos".
   2. The pour: a code-drawn wine glass that fills as the visitor scrolls through the story.
      Driven by IntersectionObserver + requestAnimationFrame while the section is on screen,
      never by a scroll listener. Reduced motion draws one still, filled glass. */
(function () {
  'use strict';
  const $ = (s, el) => (el || document).querySelector(s), $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const RM = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- 1. reels ---------- */
  const vids = $$('video[data-src]'), btn = $('#vidToggle');
  let paused = RM.matches;
  const shown = v => v.getClientRects().length > 0 && getComputedStyle(v).display !== 'none';
  function start(v) {
    let inView = v._in;
    if (inView === undefined) { const r = v.getBoundingClientRect(); inView = r.bottom > 0 && r.top < innerHeight; }  // observer has not reported yet
    if (paused || !inView || !shown(v)) return;
    if (!v.getAttribute('src')) v.src = v.dataset.src;
    const p = v.play(); if (p && p.catch) p.catch(() => {});
  }
  function label() {
    if (!btn) return;
    btn.textContent = paused ? 'Play the videos' : 'Pause the videos';
    btn.setAttribute('aria-pressed', String(paused));
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { e.target._in = e.isIntersecting; if (e.isIntersecting) start(e.target); else e.target.pause(); }), { threshold: 0.25 });
    vids.forEach(v => io.observe(v));
  }
  if (btn) btn.addEventListener('click', () => { paused = !paused; label(); vids.forEach(v => paused ? v.pause() : start(v)); });
  label();
  $$('[data-rail]').forEach(b => b.addEventListener('click', () => {
    const r = $('#rail'); r.scrollBy({ left: Number(b.dataset.rail) * r.clientWidth * 0.8, behavior: RM.matches ? 'auto' : 'smooth' });
  }));

  /* ---------- 2. the pour ---------- */
  const sec = $('#story'), cv = $('#pourCanvas');
  if (!sec || !cv || !cv.getContext) return;
  const ctx = cv.getContext('2d');
  const steps = $$('.step', sec).filter(s => !s.classList.contains('step-intro'));

  // Scene in a 580 x 640 box, wide enough for the whole bottle. Glass at x 230; bowl from the rim (y 262) to the stem (y 482).
  const BOX_W = 580, BOX_H = 640, GX = 230, RIM = 262, BOT = 482, STEM_END = 608;
  const hw = u => 5 + 100 * Math.sqrt(Math.max(0, 1 - ((u - 0.4) / 0.6) ** 2)); // half width of the bowl at depth u (0 rim, 1 bottom)
  const yAt = u => RIM + u * (BOT - RIM);
  const TIP = { x: 268, y: 112 };                 // where the wine leaves the bottle
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = t => t * t * (3 - 2 * t);

  let W = 0, H = 0, k = 1, ox = 0, oy = 0, dpr = 1;
  let fill = 0, flow = 0, angle = 22, raf = 0, last = 0, on = false, t = 0;
  const drops = [];

  function size() {
    const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return false;
    dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    k = Math.min(W / BOX_W, H / (BOX_H + 90)); ox = (W - BOX_W * k) / 2; oy = (H - (BOX_H + 90) * k) / 2 + 90 * k;   // centred, with headroom above for the bottle
    return true;
  }
  function progress() {
    const r = sec.getBoundingClientRect(), span = r.height - innerHeight;
    return span > 0 ? clamp(-r.top / span, 0, 1) : 1;
  }
  const target = p => ease(clamp((p - 0.06) / 0.84, 0, 1));
  const levelU = f => 1 - 0.6 * f;                // full pour stops at the widest point of the bowl

  function bowlPath(u0, u1) {                     // left side down, right side up, between depths u0 and u1
    ctx.beginPath();
    const n = 36;
    for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; ctx.lineTo(GX - hw(u), yAt(u)); }
    for (let i = n; i >= 0; i--) { const u = u0 + (u1 - u0) * i / n; ctx.lineTo(GX + hw(u), yAt(u)); }
    ctx.closePath();
  }
  function side(sign, u0, u1) {
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const u = u0 + (u1 - u0) * i / 40; ctx[i ? 'lineTo' : 'moveTo'](GX + sign * hw(u), yAt(u)); }
  }

  function drawBottle(a) {
    ctx.save();
    ctx.translate(TIP.x, TIP.y); ctx.rotate(a * Math.PI / 180);
    // local axis: +x runs from the lip up into the bottle
    const glass = ctx.createLinearGradient(0, -34, 0, 34);
    glass.addColorStop(0, '#060d09'); glass.addColorStop(0.28, '#21402e'); glass.addColorStop(0.42, '#3b6149');
    glass.addColorStop(0.55, '#173022'); glass.addColorStop(1, '#040906');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.moveTo(0, -7.5); ctx.lineTo(10, -7.5); ctx.lineTo(10, -6.2); ctx.lineTo(74, -6.2);
    ctx.bezierCurveTo(98, -6.2, 104, -31, 128, -31); ctx.lineTo(322, -31);
    ctx.quadraticCurveTo(330, -31, 330, -23); ctx.lineTo(330, 23); ctx.quadraticCurveTo(330, 31, 322, 31);
    ctx.lineTo(128, 31); ctx.bezierCurveTo(104, 31, 98, 6.2, 74, 6.2); ctx.lineTo(10, 6.2); ctx.lineTo(10, 7.5); ctx.lineTo(0, 7.5);
    ctx.closePath(); ctx.fill();
    // foil capsule on the neck
    const foil = ctx.createLinearGradient(0, -7, 0, 7);
    foil.addColorStop(0, '#5a4418'); foil.addColorStop(0.4, '#e2c47a'); foil.addColorStop(1, '#4a3712');
    ctx.fillStyle = foil; ctx.fillRect(12, -6.6, 50, 13.2);
    // label
    ctx.fillStyle = '#efe6cc'; ctx.fillRect(172, -27, 92, 54);
    ctx.strokeStyle = '#a8873b'; ctx.lineWidth = 1; ctx.strokeRect(176, -23, 84, 46);
    ctx.save(); ctx.translate(218, 0); ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#14261b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'italic 500 22px "Cormorant Garamond", Georgia, serif'; ctx.fillText('H&C', 0, -8);
    ctx.font = '600 7px "Hanken Grotesk", system-ui, sans-serif'; ctx.fillText('CELLAR', 0, 10);
    ctx.restore();
    // a long highlight down the shoulder
    ctx.strokeStyle = 'rgba(241,234,216,.18)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(90, -9); ctx.bezierCurveTo(104, -22, 112, -24, 128, -24); ctx.lineTo(300, -24); ctx.stroke();
    ctx.restore();
  }

  function draw(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);

    // candle-light glow behind the glass and a soft shadow under the foot
    const glow = ctx.createRadialGradient(GX, 380, 10, GX, 380, 260);
    glow.addColorStop(0, 'rgba(216,178,92,.16)'); glow.addColorStop(1, 'rgba(216,178,92,0)');
    ctx.fillStyle = glow; ctx.fillRect(-200, 60, 800, 620);
    const sh = ctx.createRadialGradient(GX, STEM_END + 6, 4, GX, STEM_END + 6, 110);
    sh.addColorStop(0, 'rgba(0,0,0,.45)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(GX, STEM_END + 6, 110, 16, 0, 0, Math.PI * 2); ctx.fill();

    // back of the glass
    bowlPath(0, 1); ctx.fillStyle = 'rgba(241,234,216,.045)'; ctx.fill();
    ctx.strokeStyle = 'rgba(241,234,216,.16)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(GX, RIM, hw(0), hw(0) * 0.15, 0, Math.PI, Math.PI * 2); ctx.stroke();

    // the wine
    const uL = levelU(fill), yL = yAt(uL), rx = hw(uL), ry = rx * 0.15;
    if (fill > 0.004) {
      ctx.save(); bowlPath(0, 1); ctx.clip();
      ctx.beginPath();
      for (let i = 0; i <= 36; i++) { const u = uL + (1 - uL) * i / 36; ctx.lineTo(GX - hw(u), yAt(u)); }
      for (let i = 36; i >= 0; i--) { const u = uL + (1 - uL) * i / 36; ctx.lineTo(GX + hw(u), yAt(u)); }
      ctx.ellipse(GX, yL, rx, ry, 0, 0, Math.PI, false);
      ctx.closePath();
      const body = ctx.createLinearGradient(0, yL, 0, BOT);
      body.addColorStop(0, '#8d1c31'); body.addColorStop(0.55, '#5e0f20'); body.addColorStop(1, '#350612');
      ctx.fillStyle = body; ctx.fill();
      const edge = ctx.createLinearGradient(GX - rx, 0, GX + rx, 0);
      edge.addColorStop(0, 'rgba(10,0,3,.55)'); edge.addColorStop(0.3, 'rgba(10,0,3,0)'); edge.addColorStop(0.72, 'rgba(255,120,140,.10)'); edge.addColorStop(1, 'rgba(10,0,3,.5)');
      ctx.fillStyle = edge; ctx.fill();
      // surface, with rings where the stream lands
      const top = ctx.createRadialGradient(GX - rx * 0.25, yL - ry * 0.4, 2, GX, yL, rx);
      top.addColorStop(0, '#c4475c'); top.addColorStop(0.5, '#9b2338'); top.addColorStop(1, '#6d1426');
      ctx.fillStyle = top; ctx.beginPath(); ctx.ellipse(GX, yL, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      if (flow > 0.05) {
        const hitX = GX + 14;
        for (let i = 0; i < 3; i++) {
          const ph = ((t / 900) + i / 3) % 1, rr = 6 + ph * rx * 0.7;
          ctx.strokeStyle = 'rgba(255,190,200,' + (0.28 * (1 - ph) * flow).toFixed(3) + ')'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(hitX, yL, rr, rr * 0.15, 0, 0, Math.PI * 2); ctx.stroke();
        }
      }
      ctx.restore();
    }

    // the stream, from the lip of the bottle to the surface
    if (flow > 0.02) {
      const sx = TIP.x - 2, sy = TIP.y + 4, ex = GX + 14, ey = fill > 0.004 ? yL : yAt(0.985);
      const w = 1.4 + 5.2 * flow;
      const st = ctx.createLinearGradient(0, sy, 0, ey);
      st.addColorStop(0, 'rgba(120,20,40,' + (0.95 * flow + 0.05).toFixed(3) + ')'); st.addColorStop(1, 'rgba(150,30,52,' + (0.9 * flow + 0.1).toFixed(3) + ')');
      ctx.fillStyle = st;
      const wob = Math.sin(t / 70) * 0.6 * flow;
      ctx.beginPath();
      ctx.moveTo(sx - w / 2, sy);
      ctx.bezierCurveTo(sx - 14 - w / 2, sy + 30, ex - w * 0.35 + wob, ey - (ey - sy) * 0.5, ex - w * 0.32 + wob, ey);
      ctx.lineTo(ex + w * 0.32 + wob, ey);
      ctx.bezierCurveTo(ex + w * 0.35 + wob, ey - (ey - sy) * 0.5, sx - 14 + w / 2, sy + 30, sx + w / 2, sy);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,170,185,' + (0.35 * flow).toFixed(3) + ')'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(sx - w / 4, sy + 2); ctx.bezierCurveTo(sx - 15, sy + 30, ex - 1 + wob, ey - (ey - sy) * 0.5, ex - 1 + wob, ey - 2); ctx.stroke();
      if (dt && Math.random() < flow * 0.9) drops.push({ x: ex + (Math.random() - 0.5) * 8, y: ey - 1, vx: (Math.random() - 0.5) * 0.09, vy: -0.08 - Math.random() * 0.12, r: 0.8 + Math.random() * 1.6, life: 1 });
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      if (dt) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 0.0009 * dt; d.life -= dt / 700; }
      if (d.life <= 0 || d.y > yL + 2) { drops.splice(i, 1); continue; }
      ctx.fillStyle = 'rgba(165,36,58,' + d.life.toFixed(3) + ')'; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    }

    // front of the glass: sides, rim, highlights, stem and foot
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(241,234,216,.62)'; ctx.lineWidth = 1.6;
    side(-1, 0, 1); ctx.stroke(); side(1, 0, 1); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(GX, RIM, hw(0), hw(0) * 0.15, 0, 0, Math.PI); ctx.stroke();
    ctx.strokeStyle = 'rgba(241,234,216,.3)'; ctx.lineWidth = 5;
    ctx.beginPath(); for (let i = 0; i <= 30; i++) { const u = 0.08 + 0.55 * i / 30; ctx[i ? 'lineTo' : 'moveTo'](GX - hw(u) + 15, yAt(u)); } ctx.stroke();
    ctx.strokeStyle = 'rgba(241,234,216,.14)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); for (let i = 0; i <= 20; i++) { const u = 0.18 + 0.3 * i / 20; ctx[i ? 'lineTo' : 'moveTo'](GX + hw(u) - 13, yAt(u)); } ctx.stroke();
    const stem = ctx.createLinearGradient(GX - 5, 0, GX + 5, 0);
    stem.addColorStop(0, 'rgba(241,234,216,.55)'); stem.addColorStop(0.5, 'rgba(241,234,216,.18)'); stem.addColorStop(1, 'rgba(241,234,216,.5)');
    ctx.fillStyle = stem;
    ctx.beginPath(); ctx.moveTo(GX - 7, BOT - 4); ctx.quadraticCurveTo(GX - 3, BOT + 14, GX - 3, BOT + 30); ctx.lineTo(GX - 3.4, STEM_END - 8);
    ctx.quadraticCurveTo(GX - 4, STEM_END - 1, GX - 16, STEM_END); ctx.lineTo(GX + 16, STEM_END); ctx.quadraticCurveTo(GX + 4, STEM_END - 1, GX + 3.4, STEM_END - 8);
    ctx.lineTo(GX + 3, BOT + 30); ctx.quadraticCurveTo(GX + 3, BOT + 14, GX + 7, BOT - 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(241,234,216,.08)'; ctx.strokeStyle = 'rgba(241,234,216,.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(GX, STEM_END + 2, 74, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    drawBottle(angle);
  }

  function frame(now) {
    const dt = last ? Math.min(64, now - last) : 16; last = now; t = now;
    const before = fill, goal = target(progress());
    fill += (goal - fill) * (1 - Math.pow(0.9, dt / 16));
    if (Math.abs(goal - fill) < 0.0005) fill = goal;
    const rate = Math.max(0, fill - before) / dt * 1000;           // fill per second
    flow += (clamp(rate * 5, 0, 1) - flow) * (1 - Math.pow(0.86, dt / 16));
    const want = 22 - (50 + 16 * fill) * clamp(flow * 1.4, 0, 1);   // neck dips to pour while scrolling, lifts back when the scrolling stops
    angle += (want - angle) * (1 - Math.pow(0.88, dt / 16));
    draw(dt);
    raf = on ? requestAnimationFrame(frame) : 0;
  }
  function still() {                                                // reduced motion: one filled glass, bottle at rest
    if (!size()) return; fill = 1; flow = 0; angle = 22; draw(0);
  }
  function mark() {
    const p = progress();
    steps.forEach((s, i) => s.classList.toggle('on', RM.matches || p >= (i + 0.35) / (steps.length + 0.4)));
  }

  if (RM.matches || !('IntersectionObserver' in window)) {
    still(); steps.forEach(s => s.classList.add('on'));
    if ('ResizeObserver' in window) new ResizeObserver(still).observe(cv);
    return;
  }
  size();
  new ResizeObserver(() => { if (size()) draw(0); }).observe(cv);
  new IntersectionObserver(es => es.forEach(e => {
    on = e.isIntersecting;
    if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); }
  }), { rootMargin: '10% 0px' }).observe(sec);
  // step highlights follow the same progress; checked by observers on each step, not on scroll
  const so = new IntersectionObserver(mark, { threshold: [0, 0.25, 0.5, 0.75, 1] });
  steps.forEach(s => so.observe(s));
  fill = target(progress()); draw(0); mark();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => draw(0));
})();
