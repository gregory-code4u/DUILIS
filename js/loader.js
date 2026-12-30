/* loading screen: the composition draws itself in lines as files arrive */
(() => {
  /* the warning plaque lives 8 s, then bows out; assets keep streaming in
     behind it, so the drawing is already underway when it leaves */
  const warn = $('#warn');
  if (warn) {
    setTimeout(() => warn.style.pointerEvents = 'none', 8100);
    setTimeout(() => warn.remove(), 9800);
  }
  const box = $('#loader'), world = $('#ldWorld'), flat = $('#ldFlat'), btn = $('#ldGo'), sway = $('#ldSway');
  const hidden = [stage, $('.bar'), $('#letters'), meta, desc, hint];
  hidden.forEach(e => e.inert = true);
  box.dataset.theme = root.dataset.theme;
  const flip = setInterval(() => box.dataset.theme = box.dataset.theme === 'dark' ? 'light' : 'dark', 5000);
  let painted = -1, primed = false, paths = [], shown = 0, prev = performance.now(), going = false, ready = false, signEl = null;
  const contours = {};   // src -> {w, h, d}: outlines traced from the site's own images
  const btnWord = btn.querySelector('.ldWord');
  const label = t => { btnWord.textContent = t.toLowerCase(); btn.setAttribute('aria-label', t.toLowerCase()); };
  let traced = 0;

  function trace(img, src, detail) {
    const k = Math.min(1, 520 / Math.max(img.naturalWidth, img.naturalHeight)) * (img.naturalWidth < 200 ? 240 / img.naturalWidth : 1);
    const w = Math.round(img.naturalWidth * k) + 2, h = Math.round(img.naturalHeight * k) + 2;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(img, 1, 1, w - 2, h - 2);
    const px = x.getImageData(0, 0, w, h).data;
    let d = outline(w, h, i => px[i + 3] > 70);
    if (detail) d += outline(w, h, i => px[i + 3] > 70 && px[i] + px[i + 1] + px[i + 2] > 384);
    contours[src] = { w, h, d };
  }
  function outline(w, h, test) {
    const on = (i, j) => test((j * w + i) * 4);
    const next = new Map();   // directed pixel edges along the alpha boundary
    const edge = (a, b, c2, d) => { const s = a + ',' + b; (next.get(s) || next.set(s, []).get(s)).push(c2 + ',' + d); };
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      if (!on(i, j)) continue;
      if (!on(i, j - 1)) edge(i, j, i + 1, j);
      if (!on(i + 1, j)) edge(i + 1, j, i + 1, j + 1);
      if (!on(i, j + 1)) edge(i + 1, j + 1, i, j + 1);
      if (!on(i - 1, j)) edge(i, j + 1, i, j);
    }
    let d = '';
    for (const start of next.keys()) {
      let p = start; const pts = [];
      while (next.get(p) && next.get(p).length) { pts.push(p); p = next.get(p).pop(); }
      if (pts.length < 20) continue;   // specks cost frames and are invisible
      /* two Chaikin passes cut the pixel staircase into true curves —
         the contour stays exact, only the jaggedness goes */
      const xy = chaikin(chaikin(pts.map(s => s.split(',').map(Number)))), half = xy.length >> 1;
      d += 'M' + simplify(xy.slice(0, half + 1)).concat(simplify(xy.slice(half)).slice(1)).join('L') + 'Z';
    }
    return d;
  }

  /* Chaikin corner-cutting on a closed ring: same shape, no sharp corners */
  function chaikin(p) {
    const out = [];
    for (let i = 0; i < p.length; i++) {
      const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length];
      out.push([ax * .75 + bx * .25, ay * .75 + by * .25], [ax * .25 + bx * .75, ay * .25 + by * .75]);
    }
    return out;
  }

  /* Ramer–Douglas–Peucker: the same shape with a fraction of the points */
  function simplify(p) {
    const [ax, ay] = p[0], [bx, by] = p[p.length - 1], len = Math.hypot(bx - ax, by - ay) || 1;
    let far = 0, at = 0;
    for (let i = 1; i < p.length - 1; i++) {
      const d = Math.abs((bx - ax) * (ay - p[i][1]) - (ax - p[i][0]) * (by - ay)) / len;
      if (d > far) { far = d; at = i; }
    }
    return far > 1.1 ? simplify(p.slice(0, at + 1)).concat(simplify(p.slice(at)).slice(1)) : [p[0], p[p.length - 1]];
  }

  function add(parent, d, width, transform, opacity) {
    const e = el('path', { d, pathLength: 1, 'stroke-width': width, opacity: opacity || 1 }, parent);
    if (transform) e.setAttribute('transform', transform);
    paths.push(e); return e;
  }
  const rect = r => `M${r.left} ${r.top}h${r.width}v${r.height}h${-r.width}Z`;

  function build() {
    paths = []; world.textContent = ''; flat.textContent = '';
    world.setAttribute('viewBox', stage.getAttribute('viewBox'));
    const one = 1 / vs, g = el('g', { transform: $('#scene').getAttribute('transform') || '' }, world);
    add(g, 'M0 -2600V2600', one, axis.getAttribute('transform'), .55).style.stroke = 'var(--red)';
    add(g, 'M-2400 0H2400', one, '', .25);
    THIN.forEach(t => add(g, circ(t.r), one, '', .15));
    OUTER.slice(0, 2).forEach(a => add(g, arcPath(OUTER[2], a[0], a[1]), one, '', .9));
    LINES.forEach((t, i) => {
      const c = contours[`assets/gel/c${i}-0.webp`];
      if (!c) return;
      const D = Math.ceil(2 * t.r[1]) + 2, k = D / (c.w - 2), own = lines[i].sg.getAttribute('transform') || '';
      add(g, c.d, one / k, `${own} translate(${-D / 2 - k} ${-D / 2 - k}) scale(${k})`);
    });
    add(g, circ(4.5), one).style.stroke = 'var(--red)';

    /* screen-space parts; dy undoes the bar's entrance offset */
    const image = (sel, src, dy = 0) => {
      const c = contours[src], r = $(sel).getBoundingClientRect();
      if (!c || !r.width) return;
      const k = Math.min(r.width / (c.w - 2), r.height / (c.h - 2));
      const tx = r.left + (r.width - (c.w - 2) * k) / 2 - k, ty = r.top + dy + (r.height - (c.h - 2) * k) / 2 - k;
      add(flat, c.d, 1 / k, `translate(${tx} ${ty}) scale(${k})`);
    };
    image('#letU', 'assets/let-u.png'); image('#letI', 'assets/let-i.png'); image('#mothD', 'assets/moth-dark.png');
    const bar = $('.bar'), dy = bar.getBoundingClientRect().top < parseFloat(getComputedStyle(bar).top) ? 8 : 0;
    image('.lgu', 'assets/logo-u.png', dy); image('.lgi', 'assets/logo-i.png', dy);
    const info = $('#info').getBoundingClientRect();
    add(flat, `M${info.left} ${info.top + dy + .5}H${info.right - 1}V${info.bottom + dy}`, 1);
    /* the letter squares: exactly the borders the site draws */
    [$('#letters'), $('#boxU'), $('#boxI')].forEach(e => {
      const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      const side = { Top: `M${r.left} ${r.top + .5}H${r.right}`, Bottom: `M${r.left} ${r.bottom - .5}H${r.right}`,
        Left: `M${r.left + .5} ${r.top}V${r.bottom}`, Right: `M${r.right - .5} ${r.top}V${r.bottom}` };
      for (const n in side) if (parseFloat(cs['border' + n + 'Width'])) add(flat, side[n], 1, '', .3);
    });
    const hr = hint.getBoundingClientRect();
    add(flat, `M${hr.left} ${hr.top + hr.height / 2}L${hr.right} ${hr.top}V${hr.bottom}Z`, 1);
    const am = $('#amp').getBoundingClientRect(), sign = el('text', { x: am.left + am.width / 2, y: am.top + am.height / 2, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, flat);
    sign.style.font = getComputedStyle($('#amp')).font; sign.style.opacity = .3; sign.textContent = '&';
    sign.style.strokeDasharray = 400; sign.style.strokeDashoffset = 400; sign.style.visibility = 'hidden';
    signEl = sign;   // drawn live in the last slice of the progress bar
    /* the button sits exactly on the spiral hub, sized off the central line's
       outer edge (r = 66 scene units) so its C-arc echoes that contour */
    const R = Math.max(66 * vs * z, 72);
    btn.style.left = vcx + 'px'; btn.style.top = vcy + 'px';
    btn.style.width = btn.style.height = (2 * R / .9) + 'px';
    paint();
  }
  function paint() {
    const n = paths.length;
    paths.forEach((e, i) => {
      const q = clamp((shown - i / n * .55) / .45, 0, 1);
      if (e.q === q) return;   // only the lines still drawing are touched
      e.q = q;
      e.style.strokeDasharray = q === 1 ? 'none' : '';
      e.style.strokeDashoffset = 1 - q;
      e.style.visibility = q ? '' : 'hidden';
    });
    if (signEl) {
      const q = clamp((shown - .9) / .1, 0, 1);
      signEl.style.strokeDashoffset = 400 * (1 - q);
      signEl.style.visibility = q ? '' : 'hidden';
    }
  }

  /* once loaded, the veil closes on «начать»: a full-screen gradient centred
     on the button — no disc, no blob, the far field just dims to 84% so the
     ghost lines can shimmer through. after the press it opens again */
  const veil = $('#ldVign');
  let readyAt = 0, goAt = 0, goFrom = 0, power = 0, veilC = '0,0,0';
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  function focusIn(now) {
    if (!box.isConnected) return;
    power = goAt ? goFrom * (1 - smooth((now - goAt) / 500)) : smooth((now - readyAt - 700) / 8000);
    const br = btn.getBoundingClientRect();
    const bx = br.left + br.width / 2, by = br.top + br.height / 2;
    const mix = (a, b) => a + (b - a) * power;   // even-looking shrink of the clear hole
    const hole = mix(Math.hypot(innerWidth, innerHeight) * .6, br.width * .55, power);
    veil.style.opacity = smooth(power * 2.2);
    /* the far field stops at 70% — the original drawing stays readable
       UNDER the veil; the counter-coloured ghosts shimmer on top of it */
    veil.style.background = `radial-gradient(circle at ${bx}px ${by}px, rgba(${veilC},0) ${hole * .55}px, rgba(${veilC},.3) ${hole * .9}px, rgba(${veilC},.66) ${hole * 1.6}px, rgba(${veilC},.7) 100%)`;
    if (!goAt || now - goAt < 600) requestAnimationFrame(focusIn);
  }

  /* ghost shimmer over the veil: short half-transparent strokes in the veil's
     COUNTER colour slowly TRACE the site's own contours — each one is a small
     window crawling along a silhouette (not a redraw), 3–5 roam at once */
  const ghostsG = $('#ldGhosts');
  let ghostC = '245,245,245', ghostTarget = 0;
  const ghostPool = [];
  function spawnGhost(now) {
    const src = paths[(Math.random() * paths.length) | 0];
    if (!src) return;
    const m = src.getScreenCTM();   // the exact screen geometry of the original
    if (!m) return;
    const e = el('path', { d: src.getAttribute('d'), pathLength: 1 }, ghostsG);
    e.setAttribute('transform', `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`);
    e.style.strokeWidth = 1;
    e.style.vectorEffect = 'non-scaling-stroke';
    const len = .03 + Math.random() * .08, travel = 1 - len;
    const s0 = Math.random() * travel, dir = Math.random() < .5 ? 1 : -1;
    ghostPool.push({
      e, t0: now,
      dur: 4500 + Math.random() * 4500,          // a slow crawl, never a quick flash
      len, s0,
      span: dir > 0 ? travel - s0 : s0,          // crawl the rest of the contour
      dir,
      a: .45 + Math.random() * .35
    });
  }
  function ghosts(now) {
    if (!ready || going) return;
    if (!ghostTarget) ghostTarget = 3 + (Math.random() * 3 | 0);   // 3–5 at once
    while (ghostPool.length < ghostTarget) spawnGhost(now);
    for (let i = ghostPool.length - 1; i >= 0; i--) {
      const g = ghostPool[i], p = (now - g.t0) / g.dur;
      if (p >= 1) {
        g.e.remove(); ghostPool.splice(i, 1);
        ghostTarget = 3 + (Math.random() * 3 | 0);   // re-randomise the crowd
        continue;
      }
      const s = g.s0 + g.dir * g.span * p;
      /* the window fades in and out across its journey */
      const fade = smooth(p / .15) * smooth((1 - p) / .15);
      g.e.style.strokeDasharray = `0 ${s.toFixed(4)} ${g.len.toFixed(4)} 1`;
      g.e.style.stroke = `rgba(${ghostC},${(g.a * fade).toFixed(3)})`;
    }
  }

  function tick(now) {
    if (going) return;
    /* the plaque holds the stage: files keep streaming in behind it, but the
       drawing itself starts from zero only once the warning has left */
    if (warn && warn.isConnected) { prev = now; requestAnimationFrame(tick); return; }
    const dt = Math.min(.05, (now - prev) / 1000); prev = now;
    markInput();   // the site underneath must not drift away from its outlines
    const s = Assets.state();
    /* follows the real progress, eased; a cached visit still draws for ~3 s */
    shown = Math.min(s.p, shown + Math.min((s.p - shown) * dt * 4 + dt * .02, dt * .33));
    /* repaint every frame while anything is still drawing — the line grows
       continuously, like a live hand, not in 30 ms steps */
    if (shown !== painted) { painted = shown; paint(); }
    if (s.failed && !s.ready) { label('Повторить'); btn.classList.add('on'); btn.dataset.retry = 1; }
    else if (s.ready && primed && traced === sources.length && shown > .999 && !ready) { ready = true; label('Начать'); btn.classList.add('on');
      clearInterval(flip);   // the colour stays where the loading left it
      /* the veil takes the BACKGROUND's colour: the far field sinks into the
         backdrop, no grey disc around «начать»; ghosts stay its opposite */
      veilC = box.dataset.theme === 'dark' ? '10,10,10' : '198,198,198';
      ghostC = box.dataset.theme === 'dark' ? '245,245,245' : '10,10,10';
      box.style.setProperty('--veil', veilC);
      readyAt = now; requestAnimationFrame(focusIn);
    }
    ghosts(now);
    requestAnimationFrame(tick);
  }

  /* the burst, act one: red cuts RACE PAST the hub — each one is a short
     bright segment flying across the whole screen and off the far edge,
     never stopping. the dash window slides along the chord: nothing drawn
     at the start, nothing left at the end */
  function slash() {
    const br = btn.getBoundingClientRect(), bx = br.left + br.width / 2, by = br.top + br.height / 2;
    const R = Math.hypot(innerWidth, innerHeight);
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI, dx = Math.cos(a), dy = Math.sin(a);
      const off = (Math.random() * 2 - 1) * Math.min(innerWidth, innerHeight) * .5;
      const px = -dy * off, py = dx * off;
      const e = el('path', {
        d: `M${bx + px - dx * R} ${by + py - dy * R}L${bx + px + dx * R} ${by + py + dy * R}`,
        pathLength: 1
      }, ghostsG);
      e.style.stroke = 'var(--red)';
      e.style.strokeWidth = 1;
      e.style.vectorEffect = 'non-scaling-stroke';
      const L = .1 + Math.random() * .18;          // the flying segment's share of the chord
      e.style.strokeDasharray = `${L} 1`;
      e.style.strokeDashoffset = L;                // still outside the near edge
      e.getBoundingClientRect();                   // commit, then release
      const dur = 620 + Math.random() * 300, delay = i * 60 + Math.random() * 70;   // fast, but readable
      e.style.transition = `stroke-dashoffset ${dur | 0}ms cubic-bezier(.55,.06,.35,1) ${delay | 0}ms, opacity .25s ease ${delay + dur - 100 | 0}ms`;
      e.style.strokeDashoffset = -1;               // …and out beyond the far edge
      e.style.opacity = 0;
      setTimeout(() => e.remove(), delay + dur + 300);
    }
  }

  /* act two: every object CRUMBLES — each path (and the button's own ring)
     breaks into contour chunks plus a spray of dust sampled along its own
     geometry, all of it swept past the screen edges. the chaos is physical:
     chunks tumble around their own centres, every fragment gets its own
     speed, direction jitter and acceleration curve; the originals fade the
     instant their pieces detach */
  function shatter() {
    const cx = innerWidth / 2, cy = innerHeight / 2;
    const reach = Math.hypot(innerWidth, innerHeight) * .75 + 240;   // well past any corner
    const parts = [];
    const out = (x, y) => Math.atan2(y - cy, x - cx) + (Math.random() - .5) * 1.15;
    const ring = btn.querySelector('.ldRing');
    paths.concat(ring ? [ring] : []).forEach(e => {
      const m = e.getScreenCTM();
      if (!m || !e.getTotalLength) return;
      const k = Math.hypot(m.a, m.b) || 1;
      const col = getComputedStyle(e).stroke;
      const sw = parseFloat(getComputedStyle(e).strokeWidth) || 1;
      const d = e.getAttribute('d');
      let L = 0;
      try { L = e.getTotalLength(); } catch (_) { return; }
      e.style.transition = 'opacity .28s ease';   // the shell crumbles…
      e.style.opacity = 0;
      const baseM = `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`;
      /* local + screen coords of a point at fraction f along the contour */
      const pt = f => e.getPointAtLength(f * L);
      const spot = f => { const p = pt(f); return [m.a * p.x + m.c * p.y + m.e, m.b * p.x + m.d * p.y + m.f]; };
      /* …into tumbling contour chunks — finer, more numerous, real debris */
      const nf = 4 + (Math.random() * 4 | 0);
      for (let i = 0; i < nf; i++) {
        const flen = .02 + Math.random() * .06, s0 = Math.random() * (1 - flen);
        const g = el('g', {}, ghostsG);
        const c = el('path', { d, pathLength: 1 }, g);
        c.style.strokeDasharray = `0 ${s0.toFixed(4)} ${flen.toFixed(4)} 1`;
        c.style.stroke = col; c.style.fill = 'none';
        c.style.strokeWidth = sw; c.style.vectorEffect = 'non-scaling-stroke';
        const lp = pt(s0 + flen / 2), fx = m.a * lp.x + m.c * lp.y + m.e, fy = m.b * lp.x + m.d * lp.y + m.f;
        parts.push({
          e: g, base: baseM, k, lx: lp.x, ly: lp.y,
          rot: (Math.random() - .5) * (140 + Math.random() * 240),   // hard tumble
          ang: Math.random() < .22 ? Math.random() * Math.PI * 2 : out(fx, fy),
          dist: reach * (.5 + Math.random() * .95),
          dur: 650 + Math.random() * 850, delay: Math.random() * 140,
          pow: 1.7 + Math.random() * 1.3,
          grav: 20 + Math.random() * 110          // debris sags as it flies
        });
      }
      /* …and into dust: lagging specks and fast spray, every dot its own pace */
      const nd = Math.min(16, 4 + (L / 110 | 0));
      for (let i = 0; i < nd; i++) {
        const [sx, sy] = spot(Math.random());
        const dot = el('circle', { cx: sx, cy: sy, r: .7 + Math.random() * 1.7 }, ghostsG);
        dot.style.fill = col; dot.style.stroke = 'none';
        parts.push({
          e: dot, base: '', k: 1,
          ang: Math.random() < .3 ? Math.random() * Math.PI * 2 : out(sx, sy),
          dist: reach * (.4 + Math.random() * 1.1),
          dur: 500 + Math.random() * 1100, delay: Math.random() * 220,
          pow: 1.5 + Math.random() * 1.7,
          grav: 14 + Math.random() * 90
        });
      }
    });
    const fadeTxt = flat.querySelector('text');
    if (fadeTxt) { fadeTxt.style.transition = 'opacity .3s ease'; fadeTxt.style.opacity = 0; }
    /* the button does not pop — its ring shatters with the rest (above),
       the poured word simply dissolves into the blast */
    btn.style.transition = 'opacity .35s ease';
    btn.style.opacity = 0;
    const t0 = performance.now();
    (function fly(now) {
      const t = now - t0;
      let alive = false;
      for (const p of parts) {
        const q = (t - p.delay) / p.dur;
        if (q < 0) { alive = true; continue; }
        if (q >= 1) { p.e.remove(); continue; }
        alive = true;
        const ease = 1 - Math.pow(1 - q, p.pow);   // its own acceleration curve
        const d = p.dist * ease / p.k;
        /* gravity sags the debris as it travels — the longer the flight,
           the heavier the fall; reads as real fragments, not confetti */
        const sag = p.grav * q * q / p.k;
        const dx = (Math.cos(p.ang) * d).toFixed(2), dy = (Math.sin(p.ang) * d + sag).toFixed(2);
        if (p.base) p.e.setAttribute('transform', `${p.base} translate(${dx} ${dy}) translate(${p.lx.toFixed(2)} ${p.ly.toFixed(2)}) rotate(${(p.rot * ease).toFixed(2)}) translate(${(-p.lx).toFixed(2)} ${(-p.ly).toFixed(2)})`);
        else p.e.setAttribute('transform', `translate(${dx} ${dy})`);
        p.e.style.opacity = (1 - smooth((q - .5) / .5)).toFixed(3);
      }
      if (alive) requestAnimationFrame(fly);
    })(t0);
  }

  btn.addEventListener('click', () => {
    if (btn.dataset.retry) { delete btn.dataset.retry; btn.classList.remove('on'); Assets.all(); return; }
    if (!ready || going) return;
    going = true; vib(12);
    ghostPool.forEach(g => g.e.remove()); ghostPool.length = 0;   // the shimmer rests
    goAt = performance.now(); goFrom = power;                     // the veil starts opening
    Synth.armed = true; Synth.audio();   // inside the gesture: unlocks sound everywhere
    /* …but not a note before the site has fully assembled: the dust clears by
       ~2.5 s, the intro drawing needs ~3.3 s more — the melody enters after */
    musicAt = performance.now() + 6400;
    /* the choreography, in three beats: the red cuts race past FIRST → the
       word «начать» pours full of colour → everything explodes into dust,
       and the site draws itself on the clean field — no flash, no rings */
    setTimeout(slash, 150);
    /* the word pours full WHILE the cuts are still racing through the art */
    setTimeout(() => btn.classList.add('pressed', 'lit'), 700);
    setTimeout(shatter, 1950);
    setTimeout(() => {
      sway.style.display = 'none';
      btn.style.display = 'none';
      veil.style.display = 'none';
      box.dataset.theme = root.dataset.theme;
      box.classList.add('out');                   // the line art is gone; the site draws itself in
      hidden.forEach(e => e.inert = false);
      markInput();
      startIntro();
    }, 2550);
    setTimeout(() => { box.remove(); removeEventListener('resize', build); }, 6100);
  });

  ['pointerdown', 'touchstart', 'touchmove', 'wheel'].forEach(t => box.addEventListener(t, e => e.stopPropagation(), { passive: true }));
  addEventListener('resize', build);
  Assets.all();
  Synth.prepare().then(() => primed = true);
  const sources = ['let-u', 'let-i', 'moth-dark', 'logo-u', 'logo-i'].map(n => `assets/${n}.png`)
    .concat(LINES.map((_, i) => `assets/gel/c${i}-0.webp`));
  sources.forEach(src => Assets.get(src).then(() => {
    const im = new Image();
    im.onload = () => { trace(im, src, src.includes('gel')); traced++; build(); };
    im.onerror = () => traced++;
    im.src = Assets.url(src);
  }).catch(() => {}));
  build();
  requestAnimationFrame(tick);
})();
