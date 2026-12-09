/* Открытый урок: a page-turn-only deck for a classroom TV.
   → / Space / PageDown / Enter / click = next, ← / PageUp / Backspace = back, Home / End, F = full screen. */
(() => {
  const d = document, root = d.documentElement, $$ = (s, r = d) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slides = $$('.slide');
  let cur = 0, openedAt = 0;

  /* ---------- fit the 1920×1080 stage to any screen ---------- */
  let S = 1;
  function fit() {
    S = Math.min(innerWidth / 1920, innerHeight / 1080);
    root.style.setProperty('--s', S);
    sizeCanvases();
  }

  /* ---------- formulas (KaTeX), each wrapped for the "pen writes it" reveal ---------- */
  const OPT = { throwOnError: false, strict: false, trust: c => c.command === '\\htmlClass', macros: { '\\REL': '\\htmlClass{rel}{#1}' } };
  function renderMath() {
    if (!window.katex) return false;
    $$('.formula[data-tex]').forEach(el => {
      el.innerHTML = '<span class="wrap"><span class="w"></span><span class="pen"></span></span>';
      katex.render(el.dataset.tex, el.querySelector('.w'), OPT);
    });
    $$('.tex[data-tex]').forEach(el => katex.render(el.dataset.tex, el, OPT));
    return true;
  }
  // shrink a formula only if it would not fit its card
  function fitMath() {
    $$('.formula').forEach(el => {
      el.style.removeProperty('--fs');
      const w = el.querySelector('.w'); if (!w) return;
      const room = el.clientWidth - 140, need = w.scrollWidth;
      if (need > room) {
        const base = parseFloat(getComputedStyle(w.querySelector('.katex')).fontSize);
        el.style.setProperty('--fs', Math.floor(base * room / need) + 'px');
      }
    });
  }

  /* ---------- page turns ---------- */
  function show(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (i === cur && slides[i].classList.contains('on')) return;
    slides[cur].classList.remove('on');
    cur = i;
    const s = slides[cur];
    void s.offsetWidth;                 // restart the entrance animations every time
    s.classList.add('on');
    openedAt = performance.now();
    history.replaceState(null, '', '#' + (cur + 1));
    d.title = (s.dataset.title || '') + ' · Доказательство неравенств';
  }
  const next = () => show(cur + 1), prev = () => show(cur - 1);
  function fullscreen() {
    if (d.fullscreenElement) d.exitFullscreen && d.exitFullscreen();
    else root.requestFullscreen && root.requestFullscreen().catch(() => {});
  }
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter', 'n', 'N'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace', 'p', 'P'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') show(0);
    else if (k === 'End') show(slides.length - 1);
    else if (k === 'f' || k === 'F' || k === 'а' || k === 'А') fullscreen();
  });
  addEventListener('click', e => { if (e.button === 0) next(); });
  addEventListener('contextmenu', e => { e.preventDefault(); prev(); });
  let tx = null;
  addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  addEventListener('touchend', e => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) (dx < 0 ? next : prev)(); tx = null; }, { passive: true });
  // the mouse pointer hides itself when it's not moving
  let idle; addEventListener('mousemove', () => { d.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => d.body.classList.add('idle'), 1500); });

  /* ---------- quiet illustrations ---------- */
  const INK = '#1B2440', INK2 = 'rgba(27,36,64,.55)', RED = '#B4432F', BLUE = '#2F5BD3';
  const cvs = $$('canvas[data-vis]');
  function sizeCanvases() {
    const r = Math.min(devicePixelRatio || 1, 2) * S;
    cvs.forEach(c => { c.width = Math.round(c.clientWidth * r); c.height = Math.round(c.clientHeight * r); c._k = r; });
  }
  const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3);
  const font = (px, it = true) => `${it ? 'italic ' : ''}400 ${px}px "PT Serif", Georgia, serif`;

  // a rectangular box turning slowly; its diagonal d is drawn in
  function box(g, W, H, t, age, faces) {
    const A = 3.2, B = 1.9, C = 1.6, yaw = .65 + t * .00022, pitch = -.42, k = 118;
    const P = [], V = [];
    for (let i = 0; i < 8; i++) V.push([(i & 1 ? 1 : -1) * A / 2, (i & 2 ? 1 : -1) * C / 2, (i & 4 ? 1 : -1) * B / 2]);
    for (const [x, y, z] of V) {
      const x1 = x * Math.cos(yaw) + z * Math.sin(yaw), z1 = -x * Math.sin(yaw) + z * Math.cos(yaw);
      const y1 = y * Math.cos(pitch) - z1 * Math.sin(pitch), z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
      const f = 6 / (6 + z2);
      P.push([W / 2 + x1 * k * f, H / 2 + 10 - y1 * k * f, z2]);
    }
    const far = P.reduce((m, p, i) => p[2] > P[m][2] ? i : m, 0), nr = far ^ 7;
    const E = []; for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) E.push([i, i | b]);
    if (faces) {   // the six faces = the full surface
      const F = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];
      g.fillStyle = `rgba(180,67,47,${.05 + .03 * Math.sin(t * .0016)})`;
      for (const f of F) { if (f.includes(far)) continue; g.beginPath(); f.forEach((v, j) => g[j ? 'lineTo' : 'moveTo'](P[v][0], P[v][1])); g.closePath(); g.fill(); }
    }
    g.lineCap = g.lineJoin = 'round';
    for (const [a, b] of E) {
      const hid = a === far || b === far;
      g.setLineDash(hid ? [9, 11] : []); g.strokeStyle = hid ? 'rgba(27,36,64,.3)' : INK; g.lineWidth = hid ? 3 : 4.5;
      g.beginPath(); g.moveTo(P[a][0], P[a][1]); g.lineTo(P[b][0], P[b][1]); g.stroke();
    }
    g.setLineDash([]);
    // diagonal from corner 0 to corner 7
    const p = ease((age - 900) / 1300), a = P[nr], b = P[far];
    if (p > 0) {
      g.strokeStyle = RED; g.lineWidth = 6; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p); g.stroke();
      g.fillStyle = RED; [a, p >= 1 ? b : null].forEach(q => { if (q) { g.beginPath(); g.arc(q[0], q[1], 7, 0, 7); g.fill(); } });
    }
    g.font = font(40); g.textAlign = 'center'; g.textBaseline = 'middle';
    const lab = (i, j, s, col, off = 30) => {
      const mx = (P[i][0] + P[j][0]) / 2, my = (P[i][1] + P[j][1]) / 2, cx = W / 2, cy = H / 2 + 10, dx = mx - cx, dy = my - cy, m = Math.hypot(dx, dy) || 1;
      g.fillStyle = col; g.fillText(s, mx + dx / m * off, my + dy / m * off);
    };
    lab(nr, nr ^ 1, 'a', INK); lab(nr, nr ^ 2, 'c', INK); lab(nr, nr ^ 4, 'b', INK);
    if (p >= 1) { g.globalAlpha = ease((age - 2200) / 500); g.font = font(46); g.fillStyle = RED; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; g.fillText('d', mx + 26, my - 26); g.globalAlpha = 1; }
  }

  // axes helper
  function axes(g, o, W, H, xl, yl) {
    g.strokeStyle = INK2; g.lineWidth = 2.5; g.fillStyle = INK2; g.setLineDash([]);
    g.beginPath(); g.moveTo(o.l - 10, o.y0); g.lineTo(W - 20, o.y0); g.moveTo(o.x0, H - 20); g.lineTo(o.x0, 16); g.stroke();
    g.beginPath(); g.moveTo(W - 20, o.y0); g.lineTo(W - 34, o.y0 - 7); g.lineTo(W - 34, o.y0 + 7); g.fill();
    g.beginPath(); g.moveTo(o.x0, 16); g.lineTo(o.x0 - 7, 30); g.lineTo(o.x0 + 7, 30); g.fill();
    g.font = font(30); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(xl, W - 30, o.y0 + 28); g.fillText(yl, o.x0 - 26, 26);
  }
  function curve(g, f, X0, X1, sx, sy, p, col, lw) {
    g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
    const n = 160, end = X0 + (X1 - X0) * p;
    for (let i = 0; i <= n; i++) { const x = X0 + (end - X0) * i / n, y = f(x); const X = sx(x), Y = sy(y); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }
    g.stroke();
  }

  // e^x with its partial sums tucking in underneath, n stepping up on its own
  function exp(g, W, H, t, age) {
    const o = { l: 60, x0: 70, y0: H - 50 }, XM = 2.45, YM = 12, sx = x => o.x0 + x / XM * (W - 110), sy = y => o.y0 - y / YM * (o.y0 - 40);
    axes(g, o, W, H, 'x', 'y');
    g.save(); g.beginPath(); g.rect(0, 30, W, o.y0 - 28); g.clip();
    const fact = n => n < 2 ? 1 : n * fact(n - 1), T = (n, x) => { let s = 0; for (let k = 0; k <= n; k++) s += Math.pow(x, k) / fact(k); return s; };
    const step = Math.max(0, Math.min(6, Math.floor((age - 1600) / 1500))), N = step;   // stops at n = 6
    for (let n = 0; n < N; n++) curve(g, x => T(n, x), 0, XM, sx, sy, 1, 'rgba(47,91,211,.18)', 3);
    if (age > 1600) curve(g, x => T(N, x), 0, XM, sx, sy, ease((age - 1600 - step * 1500) / 700), BLUE, 4.5);
    curve(g, Math.exp, 0, XM, sx, sy, ease((age - 500) / 1200), RED, 6);
    g.restore();
    g.font = font(38); g.textAlign = 'left'; g.fillStyle = RED; g.globalAlpha = ease((age - 1500) / 400);
    { const X = sx(1.62), Y = sy(Math.exp(2.32)) + 4, w = g.measureText('y = e').width; g.fillText('y = e', X, Y); g.font = font(26); g.fillText('x', X + w + 2, Y - 14); }
    if (age > 1600) { g.fillStyle = BLUE; g.font = font(36); g.fillText('n = ' + N, o.x0 + 40, 56); }
    g.globalAlpha = 1;
  }

  // the two logarithm curves from the condition
  function log(g, W, H, t, age) {
    const XM = 10, YL = -1.6, YH = 1.6, o = { l: 60, x0: 60 }, sx = x => o.x0 + x / XM * (W - 100), sy = y => 30 + (YH - y) / (YH - YL) * (H - 70);
    o.y0 = sy(0);
    axes(g, o, W, H, 'x', 'y');
    g.fillStyle = INK2; g.font = font(28); g.textAlign = 'center';
    g.fillText('1', sx(1), o.y0 + 28);
    g.save(); g.beginPath(); g.rect(0, 20, W, H - 40); g.clip();
    curve(g, x => Math.log(x) / Math.log(7), .2, XM, sx, sy, ease((age - 500) / 1400), RED, 5.5);
    curve(g, x => Math.log(x) / Math.log(6), .2, XM, sx, sy, ease((age - 900) / 1400), BLUE, 5.5);
    g.restore();
    g.globalAlpha = ease((age - 2200) / 500); g.font = font(36); g.textAlign = 'left';
    const lg = (x, y, b, col) => { g.fillStyle = col; g.font = font(36); g.fillText('y = log', x, y); const w = g.measureText('y = log').width; g.font = font(24); g.fillText(b, x + w + 2, y + 12); g.font = font(36); g.fillText('x', x + w + 18, y); };
    lg(sx(4.4), sy(Math.log(9.6) / Math.log(6)) - 48, '6', BLUE);
    lg(sx(6.6), sy(Math.log(9.6) / Math.log(7)) + 52, '7', RED);
    g.globalAlpha = 1;
  }

  // unit circle: α, α+β and α−β turning gently
  function circle(g, W, H, t, age) {
    const cx = W / 2, cy = H / 2, R = 150, a = .95 + .1 * Math.sin(t * .0004), b = .5 + .12 * Math.sin(t * .0006);
    const o = { l: cx - R - 50, x0: cx, y0: cy };
    g.strokeStyle = INK2; g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx - R - 60, cy); g.lineTo(cx + R + 60, cy); g.moveTo(cx, cy + R + 30); g.lineTo(cx, cy - R - 30); g.stroke();
    const p = ease((age - 400) / 1200);
    g.strokeStyle = INK; g.lineWidth = 4.5; g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); g.stroke();
    g.globalAlpha = ease((age - 1300) / 700);
    const ray = (ang, col, label, w) => {
      const x = cx + R * Math.cos(ang), y = cy - R * Math.sin(ang);
      g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.stroke();
      g.setLineDash([7, 9]); g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x, cy); g.stroke(); g.setLineDash([]);
      g.fillStyle = col; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); g.beginPath(); g.arc(x, cy, 6, 0, 7); g.fill();
      g.font = font(34); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(label, cx + (R + 56) * Math.cos(ang), cy - (R + 38) * Math.sin(ang));
    };
    ray(a - b, BLUE, 'α − β', 4.5); ray(a + b, RED, 'α + β', 4.5); ray(a, INK, 'α', 5);
    g.globalAlpha = 1;
  }

  const DRAW = { box, exp, log, circle };
  function frame(t) {
    const s = slides[cur], age = reduce ? 1e5 : t - openedAt;
    $$('canvas[data-vis]', s).forEach(c => {
      const g = c.getContext('2d'), k = c._k || 1, W = c.width / k, H = c.height / k;
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
      DRAW[c.dataset.vis](g, W, H, 0, age, c.dataset.faces);   // t = 0: pictures stay still once drawn
    });
    drawField(t);
    requestAnimationFrame(frame);
  }

  /* ---------- background: a few very faint symbols drifting up the notebook page ---------- */
  const fc = d.getElementById('field'), fx = fc.getContext('2d');
  const GL = ['≥', '≤', '√', 'π', 'α', 'β', 'eˣ', 'x²', '∞', 'log', 'sin', 'n!', '>', '<'];
  let glyphs = [];
  function sizeField() {
    const r = Math.min(devicePixelRatio || 1, 2); fc.width = innerWidth * r; fc.height = innerHeight * r; fx.setTransform(r, 0, 0, r, 0, 0);
    glyphs = Array.from({ length: 16 }, (_, i) => ({ s: GL[i % GL.length], x: Math.random() * innerWidth, y: Math.random() * innerHeight, z: .5 + Math.random(), r: (Math.random() - .5) * .5 }));
  }
  function drawField() {
    fx.clearRect(0, 0, innerWidth, innerHeight);
    fx.fillStyle = 'rgba(27,36,64,.045)'; fx.textAlign = 'center'; fx.textBaseline = 'middle';
    for (const q of glyphs) {
      if (!reduce) { q.y -= .12 * q.z; if (q.y < -120) { q.y = innerHeight + 120; q.x = Math.random() * innerWidth; } }
      fx.save(); fx.translate(q.x, q.y); fx.rotate(q.r); fx.font = `italic 400 ${Math.round(70 * q.z * Math.max(S, .5))}px "PT Serif", Georgia, serif`; fx.fillText(q.s, 0, 0); fx.restore();
    }
  }

  /* ---------- start ---------- */
  addEventListener('resize', () => { fit(); sizeField(); fitMath(); });
  fit(); sizeField();
  const start = () => {
    renderMath(); fitMath();
    const h = parseInt(location.hash.slice(1), 10);
    cur = 0; show(h > 0 ? h - 1 : 0);
    requestAnimationFrame(frame);
  };
  (d.fonts ? Promise.race([d.fonts.ready, new Promise(r => setTimeout(r, 2500))]) : Promise.resolve()).then(() => { start(); d.fonts && d.fonts.ready.then(fitMath); });
})();
