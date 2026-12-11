(function () {
  var KEY = 'tia-glass', root = document.documentElement, s = 50;
  try { var v = localStorage.getItem(KEY); if (v !== null && v !== '' && isFinite(+v)) s = Math.max(0, Math.min(100, +v)); } catch (e) {}
  var map = function (x) { return x <= 50 ? x / 50 : 1 + (x - 50) / 50 * .9; };
  var api = window.TIA_GLASS = {
    get s() { return s; },
    get f() { return map(s); },
    set: function (x, save) {
      s = Math.max(0, Math.min(100, +x || 0));
      root.style.setProperty('--gi', map(s).toFixed(3));
      if (save) { try { if (s === 50) localStorage.removeItem(KEY); else localStorage.setItem(KEY, String(s)); } catch (e) {} }
      document.dispatchEvent(new Event('tia-glass'));
    }
  };
  root.style.setProperty('--gi', map(s).toFixed(3));
})();

(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let raf = 0, target = null, px = 0, py = 0;
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const el = e.target.closest && e.target.closest('.glass, .lite');
    if (!el) return;
    target = el; px = e.clientX; py = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = target.getBoundingClientRect();
      target.style.setProperty('--mx', (px - r.left) + 'px');
      target.style.setProperty('--my', (py - r.top) + 'px');
    });
  }, { passive: true });

  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    const el = e.target.closest && e.target.closest('.glass, .lite');
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  const lens = document.getElementById('lens');
  if (lens && !reduce) {
    document.addEventListener('click', e => {
      if (!e.target.closest || !e.target.closest('.tab')) return;
      lens.animate(
        [{ scale: '1 1' }, { scale: '1.14 .86', offset: .35 }, { scale: '.97 1.04', offset: .7 }, { scale: '1 1' }],
        { duration: 620, easing: 'ease-out' }
      );
    });
  }

  const nav = document.querySelector('.topnav');
  if (nav) {
    const rest = nav.querySelector('.nav-rest');
    const measure = () => { if (rest) rest.style.setProperty('--rest-w', (rest.scrollWidth + 8) + 'px'); };
    let compact = false, dir = 0, lastY = window.scrollY, anchor = lastY;
    const set = v => { if (v !== compact) { compact = v; nav.classList.toggle('compact', v); } };
    const onScroll = () => {
      const y = Math.max(0, window.scrollY), d = y > lastY ? 1 : y < lastY ? -1 : 0;
      if (d && d !== dir) { dir = d; anchor = lastY; }
      lastY = y;
      if (y <= 30) { set(false); return; }
      if (dir > 0 && y - anchor > 40) set(true);
      else if (dir < 0 && anchor - y > 24) set(false);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    nav.addEventListener('click', e => {
      if (compact && e.target.closest('.nav-pill')) { set(false); dir = 0; anchor = lastY; }
    });
    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    let navW = innerWidth;
    window.addEventListener('resize', () => { if (innerWidth !== navW) { navW = innerWidth; measure(); } });
    onScroll();
  }

  const note = document.getElementById('note');
  if (note) {
    const clip = note.querySelector('.note-clip');
    const text = note.querySelector('.note-text');
    const phrases = [
      'Not affiliated with Re-Logic.',
      'Terraria is a registered trademark of Re-Logic.',
      'Trademarks are the property of their respective owners.',
      'Game materials copyright Re-Logic.'
    ];
    let idx = 0;

    function fit() {
      const cs = getComputedStyle(note);
      const avail = note.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      text.style.fontSize = '';
      let w = Math.ceil(text.getBoundingClientRect().width);
      if (w > avail) {
        const base = parseFloat(getComputedStyle(text).fontSize);
        text.style.fontSize = Math.max(10.5, base * avail / w) + 'px';
        w = Math.min(Math.ceil(text.getBoundingClientRect().width), Math.floor(avail));
      }
      clip.style.width = w + 'px';
    }

    function swap() {
      idx = (idx + 1) % phrases.length;
      if (reduce) { text.textContent = phrases[idx]; fit(); return; }
      const out = text.animate(
        [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6px)' }],
        { duration: 280, easing: 'ease-in', fill: 'forwards' }
      );
      out.onfinish = () => {
        text.textContent = phrases[idx];
        fit();                      
        out.cancel();
        text.animate(
          [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
          { duration: 500, delay: 180, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }
        );
      };
    }

    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    let lastW = innerWidth;
    window.addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; fit(); } });
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', fit);
    setInterval(() => { if (!document.hidden) swap(); }, 5000);
  }

  function animateCount(el) {
    const target = parseInt(el.dataset.count, 10);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    if (reduce) { el.textContent = prefix + target + suffix; return; }
    const dur = 1200, t0 = performance.now();
    let shown = -1;
    (function tick(now) {
      const k = Math.min((now - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - k, 3);
      const v = Math.round(target * eased);
      if (v !== shown) { shown = v; el.textContent = prefix + v + suffix; }
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      e.target.querySelectorAll('[data-count]').forEach(animateCount);
      io.unobserve(e.target);
    });
  }, { threshold: 0.15 });

  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
})();

(function () {
  const root = document.documentElement, WKEY = 'tia-wall';
  const btn = document.querySelector('.settings-btn');
  if (!btn) return;
  const menu = document.createElement('div');
  menu.id = 'settings-menu'; menu.className = 'settings-menu'; menu.hidden = true;
  menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', 'Settings');
  menu.innerHTML =
    '<button class="lite-toggle" type="button" role="switch" aria-checked="false"><span class="lever"><i></i></span><span>Potato mode</span></button>' +
    '<span class="sm-title" id="sm-wall-label">Wallpaper Style:</span>' +
    '<div class="sm-seg" role="radiogroup" aria-labelledby="sm-wall-label">' +
      '<button type="button" role="radio" data-wall="ios26" aria-checked="true">iOS 26</button>' +
      '<button type="button" role="radio" data-wall="ios27" aria-checked="false">iOS 27</button>' +
    '</div>' +
    '<label class="sm-title" for="sm-glass">Liquid Glass Intensity: <span id="sm-glass-val">50</span>%</label>' +
    '<input id="sm-glass" class="sm-range" type="range" min="0" max="100" step="1" value="50">';
  document.body.appendChild(menu);

  const place = () => {
    const r = btn.getBoundingClientRect(), w = menu.offsetWidth;
    menu.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
    menu.style.top = (r.bottom + 10) + 'px';
  };
  const open = () => { menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); place(); };
  const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', () => (menu.hidden ? open() : close()));
  document.addEventListener('pointerdown', e => {
    if (!menu.hidden && !menu.contains(e.target) && !btn.contains(e.target)) close();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menu.hidden) { close(); btn.focus(); }
  });
  addEventListener('resize', () => { if (!menu.hidden) place(); });
  const nav = document.querySelector('.topnav');
  if (nav) new MutationObserver(() => { if (nav.classList.contains('compact')) close(); })
    .observe(nav, { attributes: true, attributeFilter: ['class'] });

  const radios = menu.querySelectorAll('[data-wall]');
  const mark = () => {
    const cur = root.getAttribute('data-wall') === 'ios27' ? 'ios27' : 'ios26';
    radios.forEach(b => b.setAttribute('aria-checked', b.dataset.wall === cur ? 'true' : 'false'));
  };
  radios.forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.wall;
    if (v === 'ios27') root.setAttribute('data-wall', 'ios27'); else root.removeAttribute('data-wall');
    try { if (v === 'ios27') localStorage.setItem(WKEY, v); else localStorage.removeItem(WKEY); } catch (e) {}
    mark();
    document.dispatchEvent(new Event('tia-wall'));
  }));
  mark();

  const gr = menu.querySelector('#sm-glass'), gv = menu.querySelector('#sm-glass-val');
  if (gr && window.TIA_GLASS) {
    const showG = () => { gr.value = window.TIA_GLASS.s; gv.textContent = Math.round(window.TIA_GLASS.s); };
    showG();
    gr.addEventListener('input', () => { window.TIA_GLASS.set(gr.value, true); gv.textContent = gr.value; });
    gr.addEventListener('dblclick', () => { window.TIA_GLASS.set(50, true); showG(); });
  }
})();

(function () {
  const root = document.documentElement, KEY = 'tia-lite';
  const sw = document.querySelector('.lite-toggle');
  if (!sw) return;
  const show = () => sw.setAttribute('aria-checked', root.classList.contains('potato') ? 'true' : 'false');
  show();
  sw.addEventListener('click', () => {
    const on = !root.classList.contains('potato');
    root.classList.toggle('potato', on);
    try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) {}
    if (!on && /[?&]fx=low/.test(location.search)) {
      try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
    }
    show();
    document.dispatchEvent(new Event('tia-mode'));
  });
})();

(function () {
  const root = document.documentElement;
  const wall = document.querySelector('.wall');
  if (!wall) return;
  const coarse = matchMedia('(pointer: coarse)').matches;

  const CV = {
    a: [[0.251,0.0],[0.306,0.035],[0.347,0.109],[0.352,0.212],[0.325,0.305],[0.282,0.377],[0.235,0.441],[0.186,0.503],[0.138,0.565],[0.092,0.63],[0.05,0.704],[0.017,0.792],[0.001,0.892],[0.0,0.976]],
    b: [[0.591,0.0],[0.648,0.026],[0.701,0.074],[0.727,0.165],[0.701,0.256],[0.652,0.317],[0.598,0.362],[0.543,0.401],[0.487,0.436],[0.431,0.47],[0.375,0.504],[0.319,0.54],[0.263,0.578],[0.209,0.619],[0.156,0.667],[0.105,0.721],[0.059,0.787],[0.021,0.868],[0.001,0.967]],
    c: [[0.997,0.068],[0.962,0.153],[0.915,0.217],[0.864,0.27],[0.81,0.317],[0.756,0.361],[0.702,0.404],[0.648,0.446],[0.594,0.49],[0.54,0.536],[0.487,0.581],[0.436,0.637],[0.388,0.698],[0.345,0.77],[0.311,0.857],[0.295,0.958],[0.293,1.0]],
    d: [[1.0,0.063],[0.985,0.165],[0.949,0.249],[0.908,0.325],[0.864,0.397],[0.821,0.469],[0.779,0.544],[0.741,0.624],[0.708,0.713],[0.686,0.81],[0.674,0.914],[0.67,0.999]]
  };

  const LINES = {};
  Object.keys(CV).forEach(key => {
    const p = CV[key], n = p.length;
    const away = (a, b) => { const dx = a[0] - b[0], dy = a[1] - b[1], d = Math.hypot(dx, dy) || 1; return [a[0] + dx / d * .5, a[1] + dy / d * .5]; };
    LINES[key] = [away(p[0], p[1])].concat(p, [away(p[n - 1], p[n - 2])]);
  });

  const trace = (g, p, move) => {
    if (move) g.moveTo(p[0][0], p[0][1]); else g.lineTo(p[0][0], p[0][1]);
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
      g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
    }
  };

  function silk(g, W, H) {
    const T = g.getTransform(), k = T.a;
    const S = Math.max(.6, Math.min(W / 1440, H / 810, 1.4));
    const fw = Math.min(1, Math.max(.58, W / H / 1.4)), X = W / fw, OX = -(1 - fw) / 2 * X;
    const stops = (r, st) => { st.forEach(([o, c]) => r.addColorStop(o, c)); return r; };
    const lin = (x0, y0, x1, y1, st) => stops(g.createLinearGradient(x0, y0, x1, y1), st);
    const blob = (x, y, r, rgb, a) => stops(g.createRadialGradient(x, y, 0, x, y, r),
      [[0, 'rgba(' + rgb + ',' + a + ')'], [.55, 'rgba(' + rgb + ',' + a * .45 + ')'], [1, 'rgba(' + rgb + ',0)']]);

    const sheet = (name, base, layers, sh, glow, rim) => {
      g.save(); g.translate(OX, 0); g.scale(X, H);
      g.beginPath();
      trace(g, LINES[name], true); g.lineTo(-1, 3); g.lineTo(-1, -1); g.closePath();
      if (sh) { g.shadowColor = sh[0]; g.shadowBlur = sh[1] * S * k; g.shadowOffsetX = sh[2] * S * k; g.shadowOffsetY = sh[3] * S * k; }
      g.fillStyle = base; g.fill();
      g.shadowColor = 'transparent';
      layers.forEach(f => { g.fillStyle = f; g.fill(); });
      g.save(); g.clip();
      glow.forEach(([w, bl, c]) => {
        g.save();
        g.translate(-3, 0); g.beginPath(); trace(g, LINES[name], true); g.setTransform(T);
        g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = '#000'; g.lineWidth = w * S;
        g.shadowColor = c; g.shadowBlur = bl * S * k; g.shadowOffsetX = 3 * X * k; g.shadowOffsetY = 0;
        g.stroke();
        g.restore();
      });
      g.restore();
      g.beginPath(); trace(g, LINES[name], true); g.setTransform(T);
      g.lineJoin = 'round'; g.lineCap = 'round';
      rim.forEach(([w, c]) => { g.strokeStyle = c; g.lineWidth = w * S; g.stroke(); });
      g.restore();
    };

    const rim = (a) => [[14, 'rgba(36,24,16,' + a * .07 + ')'], [10, 'rgba(255,246,232,' + a * .14 + ')'], [5.5, 'rgba(228,219,205,' + a * .8 + ')'], [1.8, 'rgba(255,253,248,' + a + ')']];

    g.save(); g.translate(OX, 0); g.scale(X, H);
    g.fillStyle = lin(.95, .3, .8, 1, [[0, '#e0dcd7'], [.45, '#c4c3c1'], [1, '#6c7889']]);
    g.fillRect(-1, -1, 4, 4);
    g.fillStyle = blob(.97, .02, .12, '236,226,214', .8); g.fillRect(-1, -1, 4, 4);
    g.fillStyle = blob(.76, 1.02, .3, '56,70,92', .6); g.fillRect(-1, -1, 4, 4);
    g.restore();

    sheet('d',
      lin(.5, .62, .8, .38, [[0, '#4f4a60'], [.5, '#8f8a9c'], [1, '#c6c1c0']]),
      [blob(.34, .96, .34, '38,34,60', .95), blob(.62, .94, .26, '128,144,168', .8), blob(.45, .74, .16, '58,56,82', .6), blob(.8, .52, .14, '214,208,208', .5)],
      ['rgba(18,20,34,.55)', 46, 22, 0], [[50, 70, 'rgba(206,206,224,.42)']], rim(.85));

    sheet('c',
      lin(.6, .3, .2, 1, [[0, '#d6cec5'], [.5, '#cdbfae'], [1, '#948f94']]),
      [blob(.04, .93, .3, '48,38,32', .95), blob(.12, .74, .2, '112,88,64', .7), blob(.26, .64, .2, '120,98,76', .55), blob(.08, .93, .14, '46,36,30', .6), blob(.24, 1.02, .2, '150,134,148', .75),
       blob(.8, .06, .3, '58,50,50', .9), blob(.97, .03, .1, '232,224,214', .75), blob(.76, .36, .16, '150,140,136', .5)],
      ['rgba(24,18,22,.4)', 36, 10, 10], [[60, 80, 'rgba(228,222,216,.5)']], rim(.95));

    sheet('b',
      '#5f4b3e',
      [blob(.68, .2, .22, '240,232,222', .95), blob(.55, .36, .16, '236,226,214', .7), blob(.1, .66, .13, '196,164,112', .65), blob(.46, .12, .2, '88,70,58', .6)],
      ['rgba(28,20,14,.7)', 70, 12, 26], [[80, 110, 'rgba(242,234,224,.62)'], [26, 36, 'rgba(250,244,234,.45)']], rim(.95));

    sheet('a',
      lin(0, 0, .36, .2, [[0, '#7a5f47'], [.5, '#a58b70'], [1, '#d6cdbd']]),
      [blob(0, .5, .34, '204,168,108', .9), blob(.2, .5, .16, '242,232,210', .8), blob(.1, .18, .3, '118,88,62', .55)],
      ['rgba(34,22,12,.55)', 50, 16, 10], [[64, 90, 'rgba(244,236,220,.55)'], [24, 34, 'rgba(250,244,232,.5)']], rim(1));
  }

  window.TIA_SILK = silk;

  let cv = null, rt = 0, lw = 0;
  const paint = () => {
    if (root.getAttribute('data-wall') !== 'ios27') { if (cv) { cv.remove(); cv = null; } return; }
    const r = wall.getBoundingClientRect(), W = Math.max(2, r.width), H = Math.max(2, r.height);
    if (!cv) {
      cv = document.createElement('canvas'); cv.className = 'silk'; cv.setAttribute('aria-hidden', 'true');
      wall.insertBefore(cv, wall.querySelector('.scrim'));
    }
    const d = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2);
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    silk(g, W, H); lw = W;
  };
  document.addEventListener('tia-wall', paint);
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { if (coarse && wall.getBoundingClientRect().width === lw) return; paint(); }, 120);
  });
  paint();
})();

(function () {
  const root = document.documentElement;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const docMode = coarse;
  const lite = () => root.classList.contains('potato');
  const wallStyle = () => root.getAttribute('data-wall') === 'ios27' ? 'ios27' : 'ios26';
  const TINTS = { ios26: [34, 78, 122], ios27: [78, 58, 42] };

  const LX = .16, LY = -.30, lastA = new WeakMap();
  function light() {
    const W = innerWidth, H = innerHeight;
    const els = Array.from(document.querySelectorAll('.glass, .lite'));
    const rects = els.map(el => el.getBoundingClientRect());
    els.forEach((el, i) => {
      const r = rects[i];
      if (r.bottom < -60 || r.top > H + 60) return;
      let a = Math.atan2(LX * W - (r.left + r.width / 2), -(LY * H - (r.top + r.height / 2))) * 180 / Math.PI;
      if (a < 0) a += 360;
      const p = lastA.get(el);
      if (p !== undefined && Math.abs(p - a) < 2) return;
      lastA.set(el, a);
      const rad = a * Math.PI / 180;
      el.style.setProperty('--la', a.toFixed(0) + 'deg');
      el.style.setProperty('--sx', (50 + Math.sin(rad) * 36).toFixed(0) + '%');
      el.style.setProperty('--sy', (50 - Math.cos(rad) * 36).toFixed(0) + '%');
    });
  }
  let q = 0, t = 0;
  function schedule() {
    if (lite()) return;
    if (coarse) { clearTimeout(t); t = setTimeout(light, 120); return; }
    if (q) return;
    q = requestAnimationFrame(() => { q = 0; light(); });
  }
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  schedule();

  const noGL = matchMedia('(prefers-reduced-transparency: reduce)').matches;

  const MAT = [
    ['.nav-pill',    { bezel: 12, str: 9,  curve: 1.7, disp: .05, tint: .16, spec: 1.00, tilt: 1.0, sat: 1.35 }],
    ['.btn',         { bezel: 16, str: 14, curve: 2.0, disp: .06, tint: .16, spec: 1.10, tilt: .8,  sat: 1.40 }],
    ['.widget',      { bezel: 30, str: 24, curve: 2.6, disp: .05, tint: .20, spec: .85,  tilt: .6,  sat: 1.45 }],
    ['.card',        { bezel: 28, str: 22, curve: 2.6, disp: .05, tint: .20, spec: .80,  tilt: .6,  sat: 1.45 }],
    ['.panel',       { bezel: 34, str: 16, curve: 3.0, disp: .04, tint: .20, spec: .50,  tilt: .3,  sat: 1.40 }],
    ['.creator',     { bezel: 24, str: 14, curve: 2.6, disp: .04, tint: .20, spec: .55,  tilt: .3,  sat: 1.40 }],
    ['.search-wrap', { bezel: 12, str: 8,  curve: 1.8, disp: .05, tint: .18, spec: .90,  tilt: .9,  sat: 1.35 }],
    ['.segmented',   { bezel: 12, str: 8,  curve: 1.8, disp: .05, tint: .18, spec: .90,  tilt: .9,  sat: 1.35 }],
    ['.dock',        { bezel: 14, str: 10, curve: 2.0, disp: .05, tint: .18, spec: .90,  tilt: .8,  sat: 1.35 }],
    ['.note',        { bezel: 12, str: 8,  curve: 1.8, disp: .04, tint: .18, spec: .80,  tilt: .6,  sat: 1.35 }]
  ];
  const DEF = { bezel: 20, str: 14, curve: 2.2, disp: .05, tint: .18, spec: .8, tilt: .6, sat: 1.40 };

  const BLOBS = [
    ['b3', .62, .62, [[0, '#e2f1f5'], [.55, '#a9d0dc'], [1, '#7fb4c6']]],
    ['b2', .76, .16, [[0, '#c9f8ea'], [.32, '#72ddc5'], [.68, '#31b3a4'], [1, '#1b8892']]],
    ['b1', .26, .80, [[0, '#8fa9f6'], [.36, '#4263e2'], [.70, '#1f33aa'], [1, '#0d1b6c']]],
    ['b4', .30, .28, [[0, '#86d6ff'], [.52, '#3590f6'], [1, '#1747c9']]]
  ];

  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uWall; uniform vec2 uRes, uView, uPtr, uLight, uTilt; uniform float uDpr, uRadius, uScroll, uI;
uniform vec4 uRect, uM1, uM2; uniform vec3 uTint;
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
vec3 wall(vec2 p){ return texture2D(uWall, clamp((p - vec2(0., uScroll)) / uView, 0., 1.)).rgb; }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 hb = uRect.zw * .5, c = uRect.xy + hb, q = p - c;
  float r = min(uRadius, min(hb.x, hb.y));
  float d = sdBox(q, hb, r);
  float a = 1. - smoothstep(-.7, .5, d);
  if (a <= 0.) discard;
  float depth = max(-d, 0.);
  float bezel = min(uM1.x, min(hb.x, hb.y));
  float t = clamp(1. - depth / bezel, 0., 1.);
  vec2 e = abs(q) - hb + r, s = vec2(q.x < 0. ? -1. : 1., q.y < 0. ? -1. : 1.);
  vec2 n = (e.x > 0. && e.y > 0.) ? normalize(e) * s : (e.x > e.y ? vec2(s.x, 0.) : vec2(0., s.y));
  float sh = uM1.y * pow(t, uM1.z);
  vec2 dir = -n;
  vec3 col = vec3(wall(p + dir * sh * (1. + uM1.w * 4.)).r, wall(p + dir * sh).g, wall(p + dir * sh * (1. - uM1.w * 4.)).b);
  float l = dot(col, vec3(.299, .587, .114));
  col = mix(vec3(l), col, uM2.w) * (1. + .07 * uI);
  col = mix(col, uTint, uM2.x);
  float vy = q.y / hb.y * .5 + .5;
  col += vec3(.70, .90, 1.) * .07 * uI * (1. - vy);
  col *= 1. - .07 * uI * smoothstep(.3, 1., vy);
  vec2 L = uLight, tl = uTilt * uM2.z;
  vec2 sp = c + L * hb * .55 + tl * hb * .25, w = (p - sp) / (hb * vec2(.85, .55));
  col += vec3(.88, .97, 1.) * exp(-dot(w, w) * 1.6) * .24 * uM2.y;
  vec2 g = (p - (sp + hb * vec2(.30, .16))) / (hb * vec2(.18, .12));
  col += vec3(1.) * exp(-dot(g, g)) * .16 * uM2.y;
  float u = dot(q, normalize(vec2(1., -.6))) / length(hb) - .30 + tl.x * .45 + tl.y * .15;
  col += vec3(.80, .95, 1.) * (1. - smoothstep(0., .22, abs(u))) * .05 * uM2.y;
  float ld = dot(n, L), edge = pow(t, 2.2);
  float lit = pow(max(ld, 0.), 2.), back = pow(max(-ld, 0.), 3.);
  col += vec3(.90, .98, 1.) * edge * (.06 + .40 * lit) * uM2.y;
  col += vec3(.40, .75, 1.) * edge * back * .30 * uI;
  col *= 1. - edge * .13 * uI * max(n.y, 0.);
  col += vec3(1.) * (1. - smoothstep(0., 1.3, abs(depth - 2.6))) * (.10 + .45 * lit) * uM2.y;
  float dp = length(p - uPtr), cur = exp(-dp * dp / (2. * 120. * 120.));
  col += vec3(.92, .99, 1.) * cur * (.14 + edge * .5) * uM2.y;
  col = clamp(col, 0., 1.);
  a *= clamp(uI * 3., 0., 1.);
  gl_FragColor = vec4(col * a, a);
}`;

  function startGL() {
    const wall = document.querySelector('.wall');
    if (!wall) return;
    const cv = document.createElement('canvas');
    cv.id = 'lgl'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = docMode
      ? 'position:absolute;left:0;top:0;width:100%;z-index:0;pointer-events:none'
      : 'position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none';
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    const mk = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    };
    const vs = mk(gl.VERTEX_SHADER, VS), fs = mk(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return; }
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ['uWall', 'uRes', 'uView', 'uPtr', 'uLight', 'uTilt', 'uDpr', 'uRadius', 'uScroll', 'uI', 'uRect', 'uM1', 'uM2', 'uTint']
      .forEach(n => U[n] = gl.getUniformLocation(prog, n));
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(U.uWall, 0);
    gl.enable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    wall.after(cv);
    if (docMode) root.classList.add('mgl');

    let alive = true, fr = 0, W = 0, H = 0, CH = 0, dpr = 1, list = [], dirty = true, shown = false, lastKey = '';
    const ptr = { x: -1e4, y: -1e4 }, tilt = { x: 0, y: 0 };

    function paintWall() {
      const k = .5, wc = document.createElement('canvas');
      wc.width = Math.max(2, Math.ceil(W * k)); wc.height = Math.max(2, Math.ceil(H * k));
      const g = wc.getContext('2d'); g.scale(k, k);
      const ang = 160 * Math.PI / 180, dx = Math.sin(ang), dy = -Math.cos(ang);
      const len = Math.abs(W * dx) + Math.abs(H * dy);
      const lg = g.createLinearGradient(W / 2 - dx * len / 2, H / 2 - dy * len / 2, W / 2 + dx * len / 2, H / 2 + dy * len / 2);
      const i27 = wallStyle() === 'ios27';
      if (i27) { lg.addColorStop(0, '#d8c7ad'); lg.addColorStop(.6, '#b09b82'); lg.addColorStop(1, '#8a7f88'); }
      else { lg.addColorStop(0, '#bcd9e2'); lg.addColorStop(.6, '#8fbccb'); lg.addColorStop(1, '#6fa5bd'); }
      g.fillStyle = lg; g.fillRect(0, 0, W, H);
      if (i27) window.TIA_SILK(g, W, H);
      (i27 ? [] : BLOBS).forEach(([cls, px, py, stops]) => {
        const el = wall.querySelector('.' + cls); if (!el) return;
        const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const ox = r.left + px * r.width, oy = r.top + py * r.height;
        const R = Math.max(Math.hypot(ox - r.left, oy - r.top), Math.hypot(ox - r.right, oy - r.top),
                           Math.hypot(ox - r.left, oy - r.bottom), Math.hypot(ox - r.right, oy - r.bottom));
        const rg = g.createRadialGradient(ox, oy, 0, ox, oy, R);
        stops.forEach(([o, col]) => rg.addColorStop(o, col));
        g.save(); g.beginPath(); g.arc(cx, cy, r.width / 2, 0, Math.PI * 2); g.clip();
        g.fillStyle = rg; g.fillRect(r.left, r.top, r.width, r.height); g.restore();
      });
      const sg = g.createLinearGradient(0, 0, 0, H);
      if (i27) { sg.addColorStop(0, 'rgba(30,20,12,.30)'); sg.addColorStop(1, 'rgba(30,20,12,.38)'); }
      else { sg.addColorStop(0, 'rgba(8,34,68,.28)'); sg.addColorStop(1, 'rgba(8,34,68,.22)'); }
      g.fillStyle = sg; g.fillRect(0, 0, W, H);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, wc);
    }

    function collect() {
      if (!alive) return;
      list = Array.from(document.querySelectorAll(docMode ? '.glass:not(.nav-pill)' : '.glass')).map(el => {
        const m = Object.assign({}, DEF, (MAT.find(([s]) => el.matches(s)) || [0, {}])[1]);
        return { el, m, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 };
      });
      dirty = true;
    }

    function resize() {
      if (!alive) return;
      const vr = wall.getBoundingClientRect();
      W = vr.width; H = vr.height;
      CH = docMode ? Math.max(2, Math.ceil(document.body.getBoundingClientRect().height)) : H;
      dpr = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2);
      if (docMode) { dpr = Math.max(.75, Math.min(dpr, 4096 / CH)); cv.style.height = CH + 'px'; }
      cv.width = Math.round(W * dpr); cv.height = Math.round(CH * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
      paintWall(); collect();
    }

    function draw() {
      const sy = docMode ? (window.scrollY || 0) : 0, M = docMode ? 500 : 0;
      const gf = window.TIA_GLASS ? window.TIA_GLASS.f : 1;
      const fStr = gf <= 1 ? gf : 1 + (gf - 1) * 1.4;
      const fSpec = gf <= 1 ? gf : 1 + (gf - 1) * .8;
      const fBez = .6 + .4 * gf;
      const fTint = gf <= 1 ? .15 + .85 * gf : 1 - .2 * (gf - 1);
      const vis = [], key = [ptr.x | 0, ptr.y | 0, (tilt.x * 200) | 0, (tilt.y * 200) | 0, sy | 0, (gf * 1000) | 0];
      for (const it of list) {
        const rc = it.el.getBoundingClientRect();
        if (rc.width < 2 || rc.bottom < -M || rc.top > H + M || rc.right < 0 || rc.left > W) continue;
        vis.push([it, rc]); key.push(rc.left.toFixed(1), rc.top.toFixed(1), rc.width.toFixed(1), rc.height.toFixed(1));
      }
      const k = key.join(',');
      if (k === lastKey && !dirty) return;
      lastKey = k; dirty = false;
      gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST);
      gl.uniform2f(U.uRes, cv.width, cv.height); gl.uniform2f(U.uView, W, H); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uScroll, sy); gl.uniform1f(U.uI, Math.min(gf, 1.6));
      gl.uniform2f(U.uPtr, ptr.x, ptr.y); gl.uniform2f(U.uTilt, tilt.x, tilt.y);
      for (const [it, rc] of vis) {
        const m = it.m, sc = it.el.offsetWidth ? rc.width / it.el.offsetWidth : 1;
        gl.uniform4f(U.uRect, rc.left, rc.top + sy, rc.width, rc.height);
        gl.uniform1f(U.uRadius, it.r * sc);
        gl.uniform4f(U.uM1, m.bezel * sc * fBez, m.str * sc * fStr, m.curve, m.disp * gf);
        gl.uniform4f(U.uM2, m.tint * fTint, m.spec * fSpec, m.tilt, 1 + (m.sat - 1) * gf);
        const tc = TINTS[wallStyle()]; gl.uniform3f(U.uTint, tc[0] / 255, tc[1] / 255, tc[2] / 255);
        let lx = LX * W - (rc.left + rc.width / 2), ly = LY * H - (rc.top + rc.height / 2);
        const ll = Math.hypot(lx, ly) || 1; gl.uniform2f(U.uLight, lx / ll, ly / ll);
        const x0 = Math.max(0, Math.floor((rc.left - 2) * dpr)), x1 = Math.min(cv.width, Math.ceil((rc.right + 2) * dpr));
        const y0 = Math.max(0, Math.floor((CH - rc.bottom - sy - 2) * dpr)), y1 = Math.min(cv.height, Math.ceil((CH - rc.top - sy + 2) * dpr));
        gl.scissor(x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (!shown) { shown = true; root.classList.add('gl'); }
    }

    function frame() {
      if (!alive) return;
      const tx = ptr.x > -1e3 ? (ptr.x / W - .5) * 2 : 0, ty = ptr.y > -1e3 ? (ptr.y / H - .5) * 2 : 0;
      tilt.x += (tx - tilt.x) * .12; tilt.y += (ty - tilt.y) * .12;
      draw(); fr = requestAnimationFrame(frame);
    }

    const onLost = e => { e.preventDefault(); alive = false; root.classList.remove('gl', 'mgl'); cv.remove(); };
    const onMove = e => { if (e.pointerType !== 'touch') { ptr.x = e.clientX; ptr.y = e.clientY; } };
    const onLeave = () => { ptr.x = ptr.y = -1e4; };
    let rt = 0, mt = 0, ht = 0, lastRW = innerWidth;
    const onResize = () => {
      if (coarse && innerWidth === lastRW) return;
      lastRW = innerWidth; clearTimeout(rt); rt = setTimeout(resize, 120);
    };
    const onWall = () => { paintWall(); dirty = true; };
    const onGlass = () => { dirty = true; };
    document.addEventListener('tia-glass', onGlass);
    document.addEventListener('tia-wall', onWall);
    cv.addEventListener('webglcontextlost', onLost);
    addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerleave', onLeave);
    addEventListener('resize', onResize);
    const mo = new MutationObserver(() => { clearTimeout(mt); mt = setTimeout(collect, 60); });
    mo.observe(document.body, { childList: true, subtree: true });
    let ro = null;
    if (docMode && window.ResizeObserver) {
      ro = new ResizeObserver(() => {
        if (Math.abs(Math.ceil(document.body.getBoundingClientRect().height) - CH) <= 2) return;
        clearTimeout(ht); ht = setTimeout(resize, 100);
      });
      ro.observe(document.body);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
    resize(); fr = requestAnimationFrame(frame);

    return function stop() {
      alive = false; cancelAnimationFrame(fr);
      clearTimeout(rt); clearTimeout(mt); clearTimeout(ht);
      removeEventListener('pointermove', onMove); root.removeEventListener('pointerleave', onLeave);
      removeEventListener('resize', onResize); document.removeEventListener('tia-wall', onWall); document.removeEventListener('tia-glass', onGlass);
      mo.disconnect(); if (ro) ro.disconnect();
      cv.remove(); root.classList.remove('gl', 'mgl');
      const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
    };
  }

  let stopGL = null;
  function sync() {
    if (lite() || noGL) { if (stopGL) { stopGL(); stopGL = null; } return; }
    if (!stopGL) stopGL = startGL() || null;
    schedule();
  }
  document.addEventListener('tia-mode', sync);
  sync();
})();


(function () {
  const dock = document.querySelector('.dock');
  const track = dock && dock.querySelector('.dock-track');
  const pages = track ? track.querySelectorAll('.dock-page') : [];
  const dots = document.querySelectorAll('.dock-dots button');
  if (pages.length < 2) return;
  const mq = matchMedia('(max-width: 520px)');
  let idx = 0, w0 = 0, w1 = 0, drag = null, moved = false;

  const paint = p => {
    dock.style.width = (w0 + (w1 - w0) * p) + 'px';
    track.style.transform = 'translateX(' + (-w0 * p) + 'px)';
  };
  const mark = i => dots.forEach((d, k) => d.classList.toggle('on', k === i));
  function go(i) { idx = i; dock.classList.remove('dragging'); paint(i); mark(i); }
  function layout() {
    if (!mq.matches) { dock.style.width = ''; track.style.transform = ''; return; }
    w0 = pages[0].offsetWidth; w1 = pages[1].offsetWidth;
    dock.classList.add('dragging'); paint(idx);
    requestAnimationFrame(() => dock.classList.remove('dragging'));
  }

  dock.addEventListener('pointerdown', e => {
    if (!mq.matches || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { x: e.clientX, id: e.pointerId, on: false, p: idx, last: idx, dx: 0 };
    moved = false;
  });
  dock.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.on) {
      if (Math.abs(dx) < 6) return;
      drag.on = true; moved = true; dock.classList.add('dragging');
      try { dock.setPointerCapture(e.pointerId); } catch (_) {}
    }
    drag.dx = dx; drag.last = Math.min(1, Math.max(0, drag.p - dx / w0));
    paint(drag.last);
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (!d.on) return;
    let to = d.last > .5 ? 1 : 0;
    if (Math.abs(d.dx) > 28) to = d.dx < 0 ? 1 : 0;
    go(to);
    setTimeout(() => { moved = false; }, 0);
  };
  dock.addEventListener('pointerup', end);
  dock.addEventListener('pointercancel', end);
  dock.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
  dock.addEventListener('focusin', e => { 
    if (!mq.matches) return;
    const pg = e.target.closest && e.target.closest('.dock-page');
    const k = pg ? Array.prototype.indexOf.call(pages, pg) : -1;
    dock.scrollLeft = 0;
    if (k > -1 && k !== idx) go(k);
  });
  addEventListener('resize', layout);
  if (mq.addEventListener) mq.addEventListener('change', layout);
  layout(); mark(0);
})();