{
'use strict';
const ARXIV = '2612.40433';                                                   // the arXiv number, once there is one, e.g. '2612.01234'
const D = window.DIFFTAU, $ = q => document.querySelector(q), all = q => [...document.querySelectorAll(q)];
const INK = '#172a3c', DIM = '#4c5f70', RED = '#c22f1f', BLUE = '#1f5fa8', GRID = '#d5dde4';
const el = (t, a = {}, ...k) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const i in a) e.setAttribute(i, a[i]); e.append(...k); return e; };
const txt = (x, y, s, a = {}) => el('text', { x, y, 'font-size': 16, ...a }, s);
const path = P => P.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('');
const num = v => Math.round(v).toLocaleString('en-US'), ret = v => String(Math.round(v));
const fit = (svg, draw) => { let w0 = 0; const go = () => { const w = Math.round(svg.clientWidth); if (w && w !== w0) { w0 = w; draw(w); } }; new ResizeObserver(go).observe(svg); go(); return () => draw(w0 || svg.clientWidth || 600); };
const size = (svg, w, h) => { svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.style.height = h + 'px'; svg.replaceChildren(); };
const tabs = (box, f) => all(box + ' .tabs button').forEach(b => b.onclick = () => { all(box + ' .tabs button').forEach(c => c.setAttribute('aria-pressed', c === b)); f(b.dataset.k); });
const interp = (X, Y, x) => { let i = X.findIndex(v => v >= x); if (i < 0) return Y[Y.length - 1]; if (i === 0) return Y[0]; const a = X[i - 1], b = X[i]; return b - a < 1e-9 ? Y[i] : Y[i - 1] + (Y[i] - Y[i - 1]) * (x - a) / (b - a); };
const arrow = (x0, y0, x1, y1, c, w = 2.4, h = 8) => { const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0), k = Math.min(h, L), bx = x1 - k * Math.cos(a), by = y1 - k * Math.sin(a), n = k * .55; return el('g', {}, el('path', { d: `M${x0} ${y0}L${bx} ${by}`, stroke: c, 'stroke-width': w, fill: 'none' }), el('path', { d: `M${x1} ${y1}L${bx - n * Math.sin(a)} ${by + n * Math.cos(a)}L${bx + n * Math.sin(a)} ${by - n * Math.cos(a)}Z`, fill: c })); };

/* ---------- videos play only while they are on screen */
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (still) all('video[autoplay]').forEach(v => { v.removeAttribute('autoplay'); v.pause(); v.controls = true; });
const seen = new IntersectionObserver(E => E.forEach(e => { const v = e.target; if (still) return; e.isIntersecting ? v.play().catch(() => {}) : v.pause(); }), { rootMargin: '120px' });
all('video[data-auto], .run video').forEach(v => { if (still) v.controls = true; seen.observe(v); });
all('.player').forEach(p => { const v = p.querySelector('video'), b = p.querySelector('.play'); v.controls = false; b.hidden = false; const go = () => { b.hidden = true; v.controls = true; v.play().catch(() => {}); }; b.onclick = go; v.addEventListener('play', () => { b.hidden = true; v.controls = true; }); v.onclick = () => { if (!b.hidden) go(); }; });
if (ARXIV) { const p = $('#paper'); p.href = 'https://arxiv.org/abs/' + ARXIV; p.removeAttribute('aria-disabled'); p.textContent = 'Paper'; $('#bibtex').textContent = $('#bibtex').textContent.replace('{2026}\n}', `{2026},\n  eprint = {${ARXIV}},\n  archivePrefix = {arXiv}\n}`); }

/* ---------- a dropped mass: time stepping against an event time that is solved for and differentiated */
{
  const g = 9.81, H0 = 1, DH = .1, DT = [50, 20, 10, 5, 2, 1, .5, .2, .1], s = $('#dt'), ball = $('#ball'), conv = $('#conv'), M = '\u2212';
  // time stepping: every quantity is a pair of its value and its derivative with respect to the starting height; contact is checked at the end of each step
  const march = (h, dt) => { let z = [h, 1], v = [0, 0], t = 0; const P = [[0, h]]; for (;;) { v = [v[0] - g * dt, v[1]]; z = [z[0] + dt * v[0], z[1] + dt * v[1]]; t += dt; P.push([t, z[0]]); if (z[0] <= 0) return { t, z, P }; } };
  // event driven: solve for the landing time, then add its derivative, which shortens or lengthens the fall
  const land = h => { const t = Math.sqrt(2 * h / g), v = -g * t, z = [0, 1], dt = -z[1] / v; return { t, z: [0, z[1] + v * dt] }; };
  const runs = DT.map(d => march(H0, d / 1e3)), high = DT.map(d => march(H0 + DH, d / 1e3)), exact = land(H0);
  const drawBall = w => {
    const h = Math.round(Math.min(Math.max(w * .86, 340), 430)), i = +s.value, dt = DT[i] / 1e3, y0 = h - 58, k = (y0 - 34) / 1.13, Y = z => y0 - z * k, r = .048 * k, xa = w * .17, xb = w * .47, fs = Math.min(16, w / 27); size(ball, w, h); const add = (...e) => ball.append(...e), at = (P, t) => P[Math.min(Math.round(t / dt), P.length - 1)][1];
    add(el('defs', {}, el('radialGradient', { id: 'st', cx: .36, cy: .3, r: .8 }, el('stop', { offset: 0, 'stop-color': '#8ea2b5' }), el('stop', { offset: .55, 'stop-color': '#3d536a' }), el('stop', { offset: 1, 'stop-color': '#1b2d40' }))), el('rect', { x: 0, y: y0, width: w, height: h - y0, fill: '#d9e0e6' }), el('path', { d: `M0 ${y0}H${w}`, stroke: INK, 'stroke-width': 1.6 }));
    [[xa, runs[i], H0, '1.0 m'], [xb, high[i], H0 + DH, '1.1 m']].forEach(([x, q, z0, n]) => { for (let t = 0; t < q.t - .02; t += .05) add(el('circle', { cx: x, cy: Y(at(q.P, t)) - r, r, fill: 'url(#st)', opacity: .3 + .3 * t / q.t })); add(el('circle', { cx: x, cy: Y(q.z[0]) - r, r, fill: 'url(#st)' }), txt(x + r + 9, Y(z0) - r + 5, 'from ' + n, { 'font-size': fs })); });
    const zp = DH * runs[i].z[1], gx = xb + w * .16; add(el('circle', { cx: gx, cy: Y(zp) - r, r, fill: 'none', stroke: INK, 'stroke-width': 2.4, 'stroke-dasharray': '6 5' }), el('circle', { cx: gx, cy: Y(0) - r, r, fill: '#fff', stroke: BLUE, 'stroke-width': 3 }));
    add(txt(gx + r + 9, Y(zp) - r + 1, 'predicted by', { 'font-size': fs }), txt(gx + r + 9, Y(zp) - r + 1 + fs * 1.15, 'time stepping', { 'font-size': fs }), txt(gx + r + 9, h - 34 + fs * .1, 'predicted by', { 'font-size': fs, style: 'fill:' + BLUE }), txt(gx + r + 9, h - 34 + fs * 1.25, 'DiffTau', { 'font-size': fs, 'font-weight': 600, style: 'fill:' + BLUE }));
  };
  const drawConv = w => {
    const h = Math.round(Math.min(Math.max(w * .86, 340), 430)), i = +s.value, l = 62, r = w - 12, t = 40, b = h - 52, X = d => l + (Math.log10(50) - Math.log10(d)) / (Math.log10(50) + 1) * (r - l), Y = e => t + (0 - Math.log10(e)) / 4 * (b - 26 - t), E = runs.map(q => Math.abs(q.z[0]) / H0), G = runs.map(q => Math.abs(q.z[1] - exact.z[1])), fs = 15; size(conv, w, h); const add = (...e) => conv.append(...e);
    [[1, '100%'], [.1, '10%'], [.01, '1%'], [.001, '0.1%'], [.0001, '0.01%']].forEach(([e, n]) => add(el('path', { d: `M${l} ${Y(e)}H${r}`, stroke: GRID }), txt(l - 8, Y(e) + 5, n, { 'text-anchor': 'end', 'font-size': fs, style: 'fill:' + DIM })));
    add(el('path', { d: `M${l} ${b}H${r}`, stroke: INK, 'stroke-width': 1.5 }), txt(l - 8, b + 5, '0', { 'text-anchor': 'end', 'font-size': fs, style: 'fill:' + DIM })); [50, 10, 1, .1].forEach(d => add(txt(X(d), h - 27, d === 50 ? '50 ms' : d, { 'text-anchor': d === 50 ? 'start' : d === .1 ? 'end' : 'middle', 'font-size': fs, style: 'fill:' + DIM }))); add(txt((l + r) / 2, h - 6, 'time step (ms)', { 'text-anchor': 'middle', 'font-size': fs }));
    add(el('path', { d: `M${X(DT[i])} ${t - 12}V${b}`, stroke: INK, 'stroke-dasharray': '3 5', opacity: .6 }));
    [[G, RED, 'its derivative, time stepping'], [E, INK, 'the motion, time stepping']].forEach(([v, c]) => add(el('path', { d: path(DT.map((d, j) => [X(d), Y(v[j])])), stroke: c, 'stroke-width': 3, fill: 'none', 'stroke-linejoin': 'round' }), ...DT.map((d, j) => el('circle', { cx: X(d), cy: Y(v[j]), r: j === i ? 7 : 4, fill: c, stroke: '#fff', 'stroke-width': 1.5 }))));
    add(el('path', { d: `M${l} ${b - 2}H${r}`, stroke: BLUE, 'stroke-width': 4 }), el('circle', { cx: X(DT[i]), cy: b - 2, r: 7, fill: BLUE, stroke: '#fff', 'stroke-width': 1.5 }));
    add(txt(r, Y(1) - 13, 'derivative, time stepping', { 'text-anchor': 'end', 'font-weight': 600, 'font-size': 16, style: 'fill:' + RED }), txt(r, Y(.03), 'motion, time stepping', { 'text-anchor': 'end', 'font-weight': 600, 'font-size': 16 }), txt(r, b - 14, 'both, DiffTau', { 'text-anchor': 'end', 'font-weight': 600, 'font-size': 16, style: 'fill:' + BLUE }));
  };
  const read = () => { const i = +s.value, z = runs[i].z[0] * 100, d = runs[i].z[1]; $('#dtv').textContent = DT[i] + ' ms'; $('#q0').textContent = (Math.abs(z) < .1 ? Math.abs(z * 10).toFixed(2) + ' mm' : Math.abs(z).toFixed(1) + ' cm') + ' too low'; $('#q0s').textContent = i < 4 ? 'contact is noticed only at the end of a step' : 'the error shrinks with the step'; $('#q1').textContent = d.toFixed(2); $('#q2').textContent = Math.abs(exact.z[1]).toFixed(2); $('#q1').style.color = RED; s.style.setProperty('--p', i / 8 * 100 + '%'); };
  const a = fit(ball, drawBall), b = fit(conv, drawConv); s.oninput = () => { a(); b(); read(); }; read();
}

/* ---------- raise the robot: the three events at which something jumps, side by side, one slider */
{
  const L = D.lift, S = D.step, dz = $('#dz'), R = 46, copy = () => L.copies[+dz.value], O = L.copies[0], T0 = [0, S.ev[1], L.on_t], T1 = c => [c.land, c.stop, c.slipt], DASH = '9 6', SIM = '#9cbfe8';
  const cap = (e, i, X, Z, k) => { const a = Math.atan2(e[i + 3] - e[i + 1], e[i + 2] - e[i]), nx = -Math.sin(a) * R, nz = Math.cos(a) * R, r = R * k, p = (x, z) => X(x).toFixed(2) + ' ' + Z(z).toFixed(2); return `M${p(e[i] + nx, e[i + 1] + nz)}A${r} ${r} 0 0 0 ${p(e[i] - nx, e[i + 1] - nz)}L${p(e[i + 2] - nx, e[i + 3] - nz)}A${r} ${r} 0 0 0 ${p(e[i + 2] + nx, e[i + 3] + nz)}Z`; };
  const foot = (ev, svg) => w => {
    const h = Math.round(Math.min(w * .6, 250)), k = Math.min(w, 420) / 104, c = copy(), q = [c.sim, c.sim2, c.sim3][ev], x0 = (ev < 2 ? L.foot : L.foot3)[4], gb = 44, y0 = h - gb, X = x => (x - x0) * k + Math.min(w * .37, 170), Z = z => y0 - z * k, tip = X(q[4]), nar = w < 290, fs = nar ? 13 : 15.5, hw = nar ? 24 : 41; size(svg, w, h);
    svg.append(el('defs', {}, el('linearGradient', { id: 'gb' + ev, x1: 0, y1: 0, x2: 0, y2: 1 }, el('stop', { offset: 0, 'stop-color': '#7fa9df' }), el('stop', { offset: 1, 'stop-color': '#2f68b1' })), el('clipPath', { id: 'cf' + ev }, el('rect', { width: w, height: h, rx: 12 }))));
    const g = el('g', { 'clip-path': `url(#cf${ev})` }); svg.append(g); const add = (...e) => g.append(...e), note = (x, t, col, a) => add(txt(x, y0 + 27, t, { 'text-anchor': a, 'font-size': fs, 'font-weight': 600, style: 'fill:' + col }));
    const hatch = (x, col) => { const n = nar ? 2 : 3; for (let i = -n; i <= n; i++) add(el('path', { d: `M${x + i * 12 + 5} ${y0 + 6}l-8 10`, stroke: col, 'stroke-width': 2 })); add(el('path', { d: `M${x - hw - 3} ${y0 + 4}H${x + hw + 6}`, stroke: col, 'stroke-width': 4 })); };
    add(el('rect', { x: 0, y: y0, width: w, height: gb, fill: '#d9e0e6' }), el('path', { d: cap(q, 0, X, Z, k), fill: '#22384d' }), el('path', { d: cap(q, 4, X, Z, k), fill: `url(#gb${ev})` }), el('path', { d: `M0 ${y0}H${w}`, stroke: INK, 'stroke-width': 1.6 }));
    add(txt(w - (ev ? 12 : 50), ev ? y0 - 12 : y0 + 27, '\u03c4 held fixed', { 'text-anchor': 'end', 'font-size': fs, 'font-weight': 600 }));
    if (ev === 0) {
      const f = c.fixed, gap = f[5] - R, yb = Z(gap), xs = X(f[4]), xa = w - 34, d = cap(f, 4, X, Z, k);
      add(el('path', { d, fill: 'none', stroke: '#fff', 'stroke-width': 6, opacity: .8 }), el('path', { d, fill: 'none', stroke: INK, 'stroke-width': 3, 'stroke-dasharray': DASH }));
      if (gap > .05) add(el('path', { d: `M${xs} ${yb}H${xa + 9}`, stroke: INK, 'stroke-width': 1.4 }), arrow(xa, yb - 24, xa, yb, INK), arrow(xa, y0 + 22, xa, y0, INK), txt(w - 10, yb - 31, gap.toFixed(1) + ' mm', { 'font-weight': 600, 'font-size': fs, 'text-anchor': 'end' }));
      note(tip, 'lands', BLUE, 'middle');
    } else if (ev === 1) {
      const v = L.slipfix.hit[0] * c.dz, x1 = w - (nar ? 55 : 62); hatch(tip, BLUE); note(tip - hw - 10, 'at rest', BLUE, 'end'); if (v > .02) { add(arrow(x1 - 10 - v * 24, y0 + 22, x1, y0 + 22, INK, 4, 12)); note(w - 12, 'slides', INK, 'end'); }
    } else {
      const v = c.v3; if (v > .02) { const L_ = nar ? 10 : 22; add(arrow(tip - 10, y0 + 22, tip - 20 - v * L_, y0 + 22, BLUE, 4, 12)); note(tip - 26 - v * L_, 'slides', BLUE, 'end'); } hatch(w - (nar ? 92 : 112), INK); note(w - 12, 'at rest', INK, 'end');
    }
  };
  const trace = (ev, svg) => w => {
    const h = 206, c = copy(), l = 2, r = w - 2, b = h - 28, top = 42, V = [[-4.3, 4, 13], [4.3, 7.1, 21], [16.86, 17.28, 7.4]][ev], X = t => l + (t - V[0]) / (V[1] - V[0]) * (r - l), Y = v => b - v / V[2] * (b - top), t0 = T0[ev], t1 = T1(c)[ev], id = 'ct' + ev; size(svg, w, h);
    svg.append(el('defs', {}, el('clipPath', { id }, el('rect', { x: l, y: 0, width: r - l, height: h })))); const g = el('g', { 'clip-path': `url(#${id})` }), add = (...e) => g.append(...e), line = (P, col, sw, dash) => add(el('path', { d: path(P), stroke: col, 'stroke-width': sw, fill: 'none', 'stroke-linejoin': 'round', ...(dash ? { 'stroke-dasharray': DASH } : {}) }));
    [[-4, -2, 0, 2, 4], [5, 6, 7], [16.9, 17, 17.1, 17.2]][ev].forEach((t, i, A) => { const e = i === A.length - 1; svg.append(el('path', { d: `M${X(t)} ${b}v5`, stroke: INK }), txt(Math.min(X(t), e && ev < 2 ? r : 1e9), h - 7, String(t).replace('-', '\u2212') + (e ? ' ms' : ''), { 'font-size': 15, 'text-anchor': e && ev < 2 ? 'end' : 'middle', style: 'fill:' + DIM })); });
    const [gv, gn] = [[5, '5 mm'], [10, '10 cm/s'], [5, '5 mm/s']][ev]; svg.append(el('path', { d: `M${l} ${Y(gv)}H${r}`, stroke: GRID }), txt(ev < 2 ? r : l + 2, Y(gv) - 6, gn, { 'font-size': 14.5, 'text-anchor': ev < 2 ? 'end' : 'start', style: 'fill:' + DIM }), g);
    add(el('path', { d: `M${l} ${b}H${r}`, stroke: INK, 'stroke-width': 1.5 }), el('path', { d: `M${X(t0)} 10V${b}`, stroke: DIM, 'stroke-dasharray': '2 5' }), el('path', { d: `M${X(t1)} 10V${b}`, stroke: BLUE, 'stroke-dasharray': '2 5' }));
    if (ev === 0) {
      line([...O.t.map((t, i) => [X(t), Y(O.h[i])]), [X(0), b], [r, b]], INK, 2.6); line([...c.t.map((t, i) => [X(t), Y(c.h[i])]), [X(c.land), b], [r, b]], SIM, 6.5);
      line([[X(0), Y(c.dz)], [r, Y(c.dz)]], INK, 3, 1); line([[X(0), b], [r, b]], BLUE, 3, 1);
    } else if (ev === 1) {
      const v = L.slipfix.hit[0] * c.dz, z = q => [...q[0].map((t, i) => [X(t), Y(q[1][i])]), [X(q[0][q[0].length - 1]), b], [r, b]]; line(z(L.slip0), INK, 2.6); line(z(c.slip), SIM, 6.5); line([[X(t0), Y(v)], [r, Y(v)]], INK, 3, 1); line([[X(t0), b], [r, b]], BLUE, 3, 1);
    } else {
      const z = q => [[l, b], ...q[0].map((t, i) => [X(t), Y(q[1][i])])], o = t => interp(L.on0[0], L.on0[1], t), pr = (A, t, i) => [X(t0 + t), Y(o(t0 + t) + c.dz * A[i])];
      line(z(L.on0), INK, 2.6); line(z(c.on), SIM, 6.5); line([[X(t0), b], ...L.on_dt.map((t, i) => pr(L.on_fix, t, i))], INK, 3, 1); line([[X(t0 + L.on_shift * c.dz), b], ...L.on_dt.map((t, i) => pr(L.on_all, t, i))], BLUE, 3, 1);
    }
    const d = Math.abs(t1 - t0); if (Math.abs(X(t1) - X(t0)) > 7) svg.append(arrow(X(t0), 16, X(t1), 16, BLUE, 3, 8)); svg.append(txt(ev === 2 ? X(t0) + 8 : Math.min(X(t0), X(t1)) - 8, 21, d < .005 ? 'same time' : d.toFixed(ev ? 2 : 1) + (ev ? ' ms earlier' : ' ms later'), { 'text-anchor': ev === 2 ? 'start' : 'end', 'font-weight': 600, 'font-size': w < 290 ? 15 : 16, style: 'fill:' + BLUE }));
  };
  const read = () => {
    const c = copy(), z = c.dz, v = L.slipfix.hit[0] * z, d1 = S.ev[1] - c.stop, d2 = L.on_t - c.slipt, p2 = -L.on_shift * z, set = (k, t) => { $('#' + k).textContent = t; }, off = z < .05; $('#dzv').textContent = z.toFixed(1) + ' mm'; dz.style.setProperty('--p', +dz.value / 56 * 100 + '%');
    set('sim0', off ? 'lands at the same time' : `lands ${c.land.toFixed(1)} ms later`); set('fix0', off ? 'lands' : `floats at ${(c.fixed[5] - R).toFixed(1)} mm`); set('tau0', 'on the ground');
    set('sim1', off ? 'stops at the same time' : `stops ${d1.toFixed(2)} ms earlier`); set('fix1', v < .05 ? 'at rest' : `slides at ${v.toFixed(1)} cm/s`); set('tau1', 'at rest');
    set('sim2', off ? 'slips at the same time' : `slips ${d2.toFixed(2)} ms earlier`); set('fix2', off ? 'slips' : `sticks ${d2.toFixed(2)} ms too long`); set('tau2', off ? 'slips at the same time' : `slips ${p2.toFixed(2)} ms earlier`);
  };
  const A = [0, 1, 2].flatMap(e => [fit($('#foot' + e), foot(e, $('#foot' + e))), fit($('#trace' + e), trace(e, $('#trace' + e)))]); dz.oninput = () => { A.forEach(f => f()); read(); }; read();
}

/* ---------- one footstep */
{
  const S = D.step, svg = $('#step'), N = ['Airborne', 'Sliding', 'Sticking', 'Sliding', 'Airborne'], E = ['Touchdown', 'Slip-to-stick', 'Stick-to-slip', 'Lift-off'], T0 = -4.2, T1 = 34;
  fit(svg, w => {
    const s = w < 640, l = s ? 6 : 104, r = w - (s ? 6 : 66), X = t => l + (t - T0) / (T1 - T0) * (r - l), f0 = 252, F = v => f0 - v * .19, v0 = 372, V = v => v0 - v * 205, h = 446; size(svg, w, h); const add = (...e) => svg.append(...e);
    [T0, ...S.ev, T1].slice(0, 5).forEach((t, i) => { const e = [...S.ev, T1][i]; add(el('rect', { x: X(t), y: 386, width: X(e) - X(t), height: 28, fill: INK, opacity: [.07, .17, .36, .17, .07][i] })); if (X(e) - X(t) > 56) add(txt((X(t) + X(e)) / 2, 405.5, N[i], { 'text-anchor': 'middle', 'font-size': 15.5, 'font-weight': 600 })); });
    S.ev.forEach((t, i) => { const x = X(t); add(el('path', { d: `M${x} 58V414`, stroke: INK, opacity: .45 })); const dy = s && i % 2 ? 0 : 18, a = s && i === 3 ? 'end' : s && i === 0 ? 'start' : 'middle'; const md = !s && w < 960 && i < 2, xt = md ? x + (i ? -34 : 34) : x, am = md ? (i ? 'start' : 'end') : 'middle'; add(txt(s ? x : xt, 16 + (s ? dy : 18), E[i], { 'text-anchor': s ? a : am, 'font-weight': 600, 'font-size': s ? 14 : 16.5 })); if (!s) add(txt(xt, 52, i < 3 ? ['velocity and force jump', 'force jumps', 'force jumps'][i] : 'no jump', { 'text-anchor': am, 'font-size': 14.5, style: 'fill:' + (i < 3 ? RED : DIM) })); });
    if (!s) { add(txt(l - 14, F(300), 'Contact', { 'text-anchor': 'end', 'font-weight': 600, style: 'fill:' + RED }), txt(l - 14, F(300) + 20, 'force', { 'text-anchor': 'end', 'font-weight': 600, style: 'fill:' + RED }), txt(l - 14, V(.22), 'Speed along', { 'text-anchor': 'end', 'font-weight': 600 }), txt(l - 14, V(.22) + 20, 'the ground', { 'text-anchor': 'end', 'font-weight': 600 }), txt(r + 10, F(500) + 5, '500 N', { 'font-size': 15, style: 'fill:' + DIM }), txt(r + 10, V(.4) + 5, '0.4 m/s', { 'font-size': 15, style: 'fill:' + DIM })); }
    else add(txt(r, F(500) - 7, '500 N', { 'text-anchor': 'end', 'font-size': 14.5, style: 'fill:' + DIM }), txt(r, V(.4) - 7, '0.4 m/s', { 'text-anchor': 'end', 'font-size': 14.5, style: 'fill:' + DIM }), txt((X(S.ev[1]) + X(S.ev[2])) / 2, V(.4) + 26, 'speed along the ground', { 'text-anchor': 'middle' }));
    add(el('path', { d: `M${l} ${F(500)}H${r}M${l} ${V(.4)}H${r}`, stroke: GRID }), el('path', { d: `M${l} ${f0}H${r}M${l} ${v0}H${r}`, stroke: INK, 'stroke-width': 1.2, opacity: .6 }));
    S.act.forEach((t, i) => { const x = X(t); add(el('path', { d: `M${x} 78V${v0}`, stroke: '#b87400', 'stroke-dasharray': '1 6', 'stroke-linecap': 'round', 'stroke-width': 2 }), el('path', { d: `M${x - 6} 70h12l-6 9z`, fill: '#e0930f' })); if (i || !s) add(txt(x + 11, 80, 'new action', { 'font-size': 14.5, 'text-anchor': i ? 'start' : 'start', style: 'fill:#8a5a00', ...(i ? {} : { x: x - 11, 'text-anchor': 'end' }) })); });
    const P = (y, Y, m = () => true) => path(S.t.map((t, i) => [X(t), Y(y[i]), t]).filter(p => m(p[2]))), a = S.t.findIndex((t, i) => t >= S.ev[1] - 1e-3 && S.fn[i] - S.ft[i] > 50), z = S.t.findIndex(t => t >= S.ev[2] - 1e-3);
    add(el('path', { d: path(S.t.slice(a - 1, z + 2).map((t, i) => [X(t), F(S.ft[a - 1 + i])])), stroke: RED, 'stroke-width': 2.6, fill: 'none', 'stroke-dasharray': '7 5' }), el('path', { d: P(S.fn, F), stroke: RED, 'stroke-width': 3, fill: 'none', 'stroke-linejoin': 'round' }));
    const j = S.t.findIndex((t, i) => i && t >= -1e-3 && S.v[i] < .05); add(el('path', { d: path(S.t.slice(j).map((t, i) => [X(t), V(S.v[j + i])])), stroke: INK, 'stroke-width': 3, fill: 'none', 'stroke-linejoin': 'round' }));
    if (!s) add(el('path', { d: `M${l} ${V(.46)}H${X(0)}`, stroke: INK, 'stroke-width': 3 }), el('path', { d: `M${X(0)} ${V(.46)}V${v0}`, stroke: INK, 'stroke-width': 3, 'stroke-dasharray': '2 5' }), txt(l + 2, V(.46) + 20, '1.9 m/s', { 'font-size': 15 }));
    const tn = s ? 10 : 9.4; add(txt(X(tn), F(interp(S.t, S.fn, tn)) - 12, 'normal force', { style: 'fill:' + RED }), txt(X(tn), F(interp(S.t, S.ft, tn)) + 24, 'friction', { style: 'fill:' + RED }));
    for (const t of [0, 10, 20, 30]) add(txt(X(t), 436, t === 30 ? '30 ms' : t, { 'text-anchor': 'middle', 'font-size': 15, style: 'fill:' + DIM }));
    const c = el('g', { opacity: 0 }), ln = el('path', { stroke: INK, 'stroke-width': 1.5 }), bg = el('rect', { rx: 9, fill: INK, width: 196, height: 96, y: 92 }), ts = [0, 1, 2, 3].map(i => txt(0, 116 + i * 21, '', { style: 'fill:#fff', 'font-size': 15.5, 'font-weight': i ? 400 : 600 })), dt = [RED, RED, INK].map(q => el('circle', { r: 5, fill: q, stroke: '#fff', 'stroke-width': 1.5 })); c.append(ln, ...dt, bg, ...ts); add(c);
    const hit = el('rect', { x: l, y: 56, width: r - l, height: h - 86, fill: 'transparent' }); add(hit); const mv = e => { const b = svg.getBoundingClientRect(), x = Math.min(Math.max((e.clientX - b.left) * w / b.width, l), r), t = T0 + (x - l) / (r - l) * (T1 - T0), k = S.ev.filter(q => q <= t).length, fn = interp(S.t, S.fn, t), ft = interp(S.t, S.ft, t), v = t < 0 ? 1.9 : interp(S.t, S.v, t), bx = x + 210 > w ? x - 208 : x + 12; c.setAttribute('opacity', 1); ln.setAttribute('d', `M${x} 58V414`); bg.setAttribute('x', bx); [N[k] + ', ' + t.toFixed(1).replace('-', '\u2212') + ' ms', `normal force ${num(fn)} N`, `friction ${num(ft)} N`, t < 0 ? 'foot speed 1.9 m/s' : `foot speed ${v.toFixed(2)} m/s`].forEach((q, i) => { ts[i].textContent = q; ts[i].setAttribute('x', bx + 14); }); [F(fn), F(ft), t < 0 ? -20 : V(v)].forEach((y, i) => { dt[i].setAttribute('cx', x); dt[i].setAttribute('cy', y); }); };
    hit.onpointermove = mv; hit.onpointerdown = mv; hit.onpointerleave = () => c.setAttribute('opacity', 0);
  });
}

/* ---------- critic: fitted to values only, or to values and slopes */
{
  const C = D.critic, s = $('#xh'), sg = v => (v < 0 ? '\u2212' : '+') + Math.abs(v).toFixed(1), at = (k, x) => interp(C.x, C[k], x);
  const draw = (svg, k, dk, slopes) => w => {
    const h = Math.round(Math.min(Math.max(w * .66, 256), 340)), l = 8, r = w - 8, b = h - 36, X = x => l + (x - 1.75) / 5.5 * (r - l), ky = (b - 98) / 22.2, Y = v => b - 30 - (v - 57.4) * ky, kx = (r - l) / 5.5, x = +s.value, v = at(k, x), g = at(dk, x), col = g > 0 ? BLUE : RED, line = q => path(C.x.map((a, i) => [X(a), Y(C[q][i])])), px = X(x), py = Y(v), tan = (m, L) => { const n = Math.hypot(kx, m * ky); return [kx / n * L, -m * ky / n * L]; };
    size(svg, w, h); const add = (...e) => svg.append(...e);
    add(el('path', { d: `M${l} ${b}H${r}`, stroke: INK, 'stroke-width': 1.5 }), txt(r, h - 9, 'state', { 'text-anchor': 'end', 'font-size': 15, style: 'fill:' + DIM }), txt(l + 2, 16, 'return', { 'font-size': 15, style: 'fill:' + DIM }));
    add(el('path', { d: line(k), stroke: '#9fadbb', 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }), el('path', { d: line('t'), stroke: INK, 'stroke-width': 1.6, 'stroke-dasharray': '7 5', fill: 'none' }));
    if (slopes) C.X.forEach((a, i) => { const [dx, dy] = tan(C.G[i], 15); add(el('path', { d: `M${X(a) - dx} ${Y(C.Y[i]) - dy}l${2 * dx} ${2 * dy}`, stroke: BLUE, 'stroke-width': 3 })); });
    C.X.forEach((a, i) => add(el('circle', { cx: X(a), cy: Y(C.Y[i]), r: 5, fill: INK, stroke: '#fff', 'stroke-width': 1.5 })));
    const [dx, dy] = tan(g, 46), d = g > 0 ? 1 : -1, end = Math.min(px + d * 56, w - 1); add(el('path', { d: `M${px} ${py}V${b}`, stroke: col, 'stroke-width': 1.6, 'stroke-dasharray': '3 5' }), el('path', { d: `M${px - dx} ${py - dy}l${2 * dx} ${2 * dy}`, stroke: col, 'stroke-width': 5, 'stroke-linecap': 'round' }), el('circle', { cx: px, cy: py, r: 8, fill: col, stroke: '#fff', 'stroke-width': 2 }), arrow(px, b, end, b, col, 5, 15), el('circle', { cx: px, cy: b, r: 5, fill: col }));
    const up = px < 120 ? 'start' : px > w - 120 ? 'end' : 'middle'; add(txt(up === 'end' ? r : up === 'start' ? l + 2 : px, Math.max(py - 40, 18), 'slope ' + sg(g), { 'text-anchor': up, 'font-weight': 600, 'font-size': 18, style: `fill:${col};paint-order:stroke;stroke:#f1f4f6;stroke-width:4px` }));
    if (x > 4.2) add(txt(X(2.95), Y(at('t', 2.95)) - 12, 'true return', { 'font-size': 15, 'text-anchor': 'end' })); add(txt(px - (d < 0 ? 68 : 14), b - 10, d > 0 ? 'right direction' : 'wrong direction', { 'text-anchor': 'end', 'font-weight': 600, style: `fill:${col};display:${px > (d < 0 ? 190 : 140) ? 'inline' : 'none'}` }));
  };
  const read = () => { const x = +s.value, f = (i, k) => { const g = at(k, x), e = $('#s' + i); e.textContent = sg(g); e.style.color = g > 0 ? BLUE : RED; if (i) $('#s' + i + 's').textContent = g > 0 ? 'the actor moves the right way' : 'the actor moves the wrong way'; }; f(0, 'dt'); f(1, 'dv'); f(2, 'db'); s.style.setProperty('--p', (x - 2) / 5 * 100 + '%'); };
  const a = fit($('#cv'), draw($('#cv'), 'v', 'dv', false)), b = fit($('#cg'), draw($('#cg'), 'b', 'db', true)); s.oninput = () => { a(); b(); read(); }; read();
}

/* ---------- how often the gradient is wrong */
{
  const R = [['frozen', 'None, as in SHAC'], ['hit', 'Touchdown'], ['hitstop', 'Touchdown and slip-to-stick'], ['all', 'All events, DiffTau']], box = $('#bars'), B = D.bars.cheetah;
  box.innerHTML = '<div class="row head"><b>Event times differentiated</b></div>' + R.map(([k, n]) => `<div class="row${k === 'all' ? ' us' : ''}" data-k="${k}"><b>${n}</b><div class="bar">${[0, 1, 2, 3].map(i => `<i class="k${i}"></i>`).join('')}</div></div>`).join('');
  const show = () => { for (const [r] of R) { const v = B[r]; box.querySelectorAll(`[data-k="${r}"] i`).forEach((e, i) => { e.style.flexBasis = v[i] + '%'; e.style.display = v[i] ? '' : 'none'; e.textContent = v[i] / 100 * box.querySelector('.bar').clientWidth > 40 ? (v[i] >= 99.5 && v[i] < 100 ? v[i].toFixed(1) : Math.round(v[i])) + '%' : ''; }); } };
  new ResizeObserver(show).observe(box);
}

/* ---------- compass: the gradient of each training batch against the exact one */
{
  const C = D.compass, s = $('#tr'), S = [0, 1, 2].map(i => $('#n' + i)), N = 128, zero = Array(N).fill(0), R = 118;
  const side = (a, i) => (i % 2 ? -1 : 1) * a, needles = S.map((v, j) => {
    v.setAttribute('viewBox', '-140 -146 280 286'); v.append(el('path', { d: `M${-R} 0A${R} ${R} 0 0 1 ${R} 0Z`, fill: j === 2 ? '#e4edf8' : '#e9eef2' }), el('path', { d: `M${-R} 0A${R} ${R} 0 0 0 ${R} 0Z`, fill: '#f8e3df' }), txt(0, -128, 'exact', { 'text-anchor': 'middle', 'font-weight': 600 }), txt(0, 136, 'backward', { 'text-anchor': 'middle', 'font-size': 15, style: 'fill:' + RED }));
    const q = zero.map(() => { const p = el('path', { d: `M0 0L-1.1 -${R - 14}L0 -${R - 4}L1.1 -${R - 14}Z`, class: 'needle' }); v.append(p); return p; }); v.append(el('circle', { r: 6, fill: INK })); return q; });
  const show = () => { const k = +s.value; [C.none[k], C.hit[k], zero].forEach((A, j) => { A.forEach((a, i) => { const p = needles[j][i]; p.style.transform = `rotate(${side(a, i)}deg)`; p.setAttribute('fill', a > 90 ? RED : j === 2 ? BLUE : '#4c5f70'); p.setAttribute('opacity', a > 90 ? .75 : j === 2 ? 1 : .42); }); }); $('#b0').textContent = C.none_back[k] + '%'; $('#b1').textContent = C.hit_back[k] + '%'; $('#trv').textContent = num(Math.round(C.n[k] / 1e3) * 1e3) + ' samples'; s.style.setProperty('--p', k / 7 * 100 + '%'); };
  s.oninput = show; show();
}

/* ---------- learning curves: over samples and over training time, side by side; and with or without gradient targets for the critic */
{
  const chart = (svg, M, C, ax, more) => w => {
    const small = w < 400, h = Math.round(Math.min(Math.max(w * .74, 300), 390)), l = 48, r = w - (small || more ? 12 : 74), b = h - 46, t = 14, X1 = ax === 'x' ? 1 : 100, X = v => l + v / X1 * (r - l), Y = v => b - v / 8900 * (b - t); size(svg, w, h); const add = (...e) => svg.append(...e);
    for (const v of [0, 2000, 4000, 6000, 8000]) add(el('path', { d: `M${l} ${Y(v)}H${r}`, stroke: v ? GRID : INK }), txt(l - 8, Y(v) + 5, v, { 'text-anchor': 'end', 'font-size': 15, style: 'fill:' + DIM }));
    for (const v of ax === 'x' ? [0, .2, .4, .6, .8, 1] : [0, 20, 40, 60, 80, 100]) add(txt(X(v), b + 21, v, { 'text-anchor': 'middle', 'font-size': 15, style: 'fill:' + DIM }));
    add(txt((l + r) / 2, h - 4, ax === 'x' ? 'samples (million)' : 'training time (minutes)', { 'text-anchor': 'middle', 'font-size': 16 }));
    if (small && !more) M.slice().reverse().forEach(([, n, c], i) => add(txt(l + 10 + [0, 64, 106, 148][i], b - 10, n, { 'font-weight': 600, 'font-size': 15, style: 'fill:' + c })));
    for (const [m, n, c] of M) { const q = C[m], P = q[ax]; add(el('path', { d: path(P.map((x, i) => [X(x), Y(q.hi[i])]).concat(P.map((x, i) => [X(x), Y(q.lo[i])]).reverse())) + 'Z', fill: c, opacity: .15 })); }
    if (more) more(add, X, Y, r, b);
    for (const [m, n, c, dash] of M) { const q = C[m], P = q[ax], e = P.length - 1; add(el('path', { d: path(P.map((x, i) => [X(x), Y(q.y[i])])), stroke: c, 'stroke-width': m === 'difftau' ? 3.6 : 2.8, fill: 'none', 'stroke-linejoin': 'round', ...(dash ? { 'stroke-dasharray': '9 6' } : {}) })); if (!more) add(el('circle', { cx: X(P[e]), cy: Y(q.y[e]), r: 5, fill: c, stroke: '#fff', 'stroke-width': 1.5 })); if (!small && !more) add(txt(X(P[e]) + 10, Y(q.y[e]) + 6 + (m === 'sac' ? 7 : m === 'difftau' ? -4 : 0), n, { 'font-weight': 600, 'font-size': 16.5, style: `fill:${c};paint-order:stroke;stroke:#fff;stroke-width:4px` })); }
    const bw = more ? 214 : 178, nr = M.length + 1, g = el('g', { opacity: 0, 'pointer-events': 'none' }), ln = el('path', { stroke: INK, 'stroke-width': 1.2, 'stroke-dasharray': '3 4' }), bg = el('rect', { rx: 9, fill: INK, width: bw, height: 12 + nr * 22, y: b - 24 - nr * 22 }), T = Array.from({ length: nr }, (_, i) => txt(0, b - nr * 22 + i * 22, '', { 'font-size': 15.5, style: 'fill:#fff', 'font-weight': i ? 400 : 600 })), O = M.map(([, , c]) => el('circle', { r: 5, fill: c, stroke: '#fff', 'stroke-width': 1.5 })); g.append(ln, ...O, bg, ...T); add(g);
    const hit = el('rect', { x: l, y: t, width: r - l, height: b - t, fill: 'transparent' }); add(hit); const mv = e => { const k = svg.getBoundingClientRect(), x = Math.min(Math.max((e.clientX - k.left) * w / k.width, l), r), v = (x - l) / (r - l) * X1, bx = x + bw + 14 > w ? x - bw - 12 : x + 12; g.setAttribute('opacity', 1); ln.setAttribute('d', `M${x} ${t}V${b}`); bg.setAttribute('x', bx); T.forEach(q => q.setAttribute('x', bx + 14)); T[0].textContent = ax === 'x' ? num(v * 1e6) + ' samples' : v.toFixed(0) + ' minutes'; M.slice().reverse().forEach(([m, n], i) => { const q = C[m], P = q[ax], inside = v >= P[0] - 1e-6 && v <= P[P.length - 1] + 1e-6, y = interp(P, q.y, v), o = O[M.length - 1 - i]; T[i + 1].textContent = `${n}  ${inside ? ret(y) : v < P[0] ? '\u2013' : ret(q.y[q.y.length - 1]) + ', finished'}`; o.setAttribute('opacity', inside ? 1 : 0); o.setAttribute('cx', x); o.setAttribute('cy', Y(y)); }); };
    hit.onpointermove = mv; hit.onpointerdown = mv; hit.onpointerleave = () => g.setAttribute('opacity', 0);
  };
  const M = [['shac', 'SHAC', '#66727f'], ['ppo', 'PPO', '#a4691b'], ['sac', 'SAC', '#6b4c9a'], ['difftau', 'DiffTau', BLUE]];
  [['#curves0', 'x'], ['#curves1', 'min']].forEach(([id, ax]) => fit($(id), chart($(id), M, D.curves, ax)));
  const E = D.effect, LB = '#6f9bd1', TB = '#3f74b4', a = E.difftau.reach, z = E['abl-all'].reach;
  fit($('#effect'), chart($('#effect'), [['abl-all', 'Values only', LB, 1], ['difftau', 'Values and slopes', BLUE]], E, 'x', (add, X, Y, r, b) => {
    const y = Y(E.ppo); add(el('path', { d: `M${X(0)} ${y}H${r}`, stroke: '#a4691b', 'stroke-width': 1.8, 'stroke-dasharray': '2 4' }), txt(r, y + 20, 'final return of PPO', { 'text-anchor': 'end', 'font-size': 15, style: 'fill:#8a5714' })); [[a, BLUE], [z, TB]].forEach(([v, c]) => add(el('path', { d: `M${X(v)} ${y}V${b}`, stroke: c, 'stroke-width': 1.6, 'stroke-dasharray': '3 5' }), el('circle', { cx: X(v), cy: y, r: 5.5, fill: c, stroke: '#fff', 'stroke-width': 1.5 })));
    add(arrow(X(z) - 2, b - 16, X(a) + 2, b - 16, INK, 2.4, 9), txt((X(a) + X(z)) / 2, b - 46, (z / a).toFixed(1) + '\u00d7 fewer', { 'text-anchor': 'middle', 'font-weight': 600, 'font-size': Math.min(16, (X(z) - X(a)) / 5.4) }), txt((X(a) + X(z)) / 2, b - 27, 'samples', { 'text-anchor': 'middle', 'font-weight': 600, 'font-size': Math.min(16, (X(z) - X(a)) / 5.4) }), txt(X(z) + 8, b - 10, '342k', { 'font-size': 15, style: 'fill:' + TB }), txt(X(a) - 7, b - 10, '82k', { 'text-anchor': 'end', 'font-size': 15, style: 'fill:' + BLUE }));
    add(txt(X(.62), Y(8450), 'values and slopes, DiffTau', { 'text-anchor': 'middle', 'font-weight': 600, 'font-size': 16, style: 'fill:' + BLUE }), txt(X(.76), Y(4350), 'values only', { 'text-anchor': 'middle', 'font-weight': 600, 'font-size': 16, style: 'fill:' + TB }));
  }));
}

/* ---------- ablation: a dot and its interval for each variant */
{
  const A = D.ablation, G = [['Critic fitted to values only', ['abl-none', 'abl-hit', 'abl-all']], ['Critic also fitted to gradients', ['crit-none', 'crit-hit', 'difftau']]], N = ['None, as in SHAC', 'Touchdown', 'All events'], K = ['#66727f', '#c0392b', BLUE], svg = $('#ablation');
  fit(svg, w => {
    const s = w < 560, l = s ? 0 : 230, r = w - (s ? 8 : 24), X = v => l + (s ? 8 : 0) + (v - 4500) / 4000 * (r - l - (s ? 8 : 0)), rh = s ? 50 : 38, gh = 34 + 3 * rh + 18, h = 2 * gh + 26; size(svg, w, h); const add = (...e) => svg.append(...e);
    for (const v of [5000, 6000, 7000, 8000]) add(el('path', { d: `M${X(v)} 30V${h - 28}`, stroke: GRID }), txt(X(v), h - 8, v, { 'text-anchor': 'middle', 'font-size': 15, style: 'fill:' + DIM }));
    G.forEach(([t, k], g) => { const y0 = g * gh; add(txt(0, y0 + 20, t, { 'font-weight': 600, 'font-size': 18 })); k.forEach((m, i) => { const [v, lo, hi] = A[m], y = y0 + 34 + (i + .5) * rh + (s ? 10 : 0), us = m === 'difftau'; add(txt(s ? 0 : l - 24, s ? y - 14 : y + 6, us ? 'All events, DiffTau' : N[i], { 'text-anchor': s ? 'start' : 'end', 'font-weight': us ? 600 : 400, style: 'fill:' + (us ? BLUE : INK), 'font-size': s ? 15 : 17 }), el('path', { d: `M${X(lo)} ${y}H${X(hi)}M${X(lo)} ${y - 6}v12M${X(hi)} ${y - 6}v12`, stroke: K[i], 'stroke-width': 3 }), el('circle', { cx: X(v), cy: y, r: 7.5, fill: K[i], stroke: '#fff', 'stroke-width': 2 })); const right = X(hi) + 74 < r; add(txt(right ? X(hi) + 12 : X(lo) - 12, y + 6, v, { 'text-anchor': right ? 'start' : 'end', 'font-weight': 600, style: 'fill:' + K[i] })); }); });
  });
}

/* ---------- citation */
$('#copy').onclick = async e => { const t = $('#bibtex').textContent; try { await navigator.clipboard.writeText(t); } catch { const s = getSelection(), g = document.createRange(); g.selectNodeContents($('#bibtex')); s.removeAllRanges(); s.addRange(g); document.execCommand('copy'); s.removeAllRanges(); } e.target.textContent = 'Copied'; setTimeout(() => e.target.textContent = 'Copy', 1600); };
}
