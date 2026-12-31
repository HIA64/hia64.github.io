(() => {
  const doc = document, root = doc.documentElement, $ = s => doc.querySelector(s), $$ = s => [...doc.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
  const noGL = matchMedia('(prefers-reduced-transparency: reduce)').matches;
  const store = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
  const fire = n => doc.dispatchEvent(new Event(n));
  const onFonts = fn => doc.fonts && doc.fonts.ready.then(fn);
  const onWidth = fn => { let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; fn(); } }); };
  const light = () => root.classList.contains('light');
  const wallStyle = () => root.getAttribute('data-wall') === '27-style' ? '27-style' : '26-style';
  const md3 = () => root.getAttribute('data-design') === 'md3';
  const closest = (e, s) => e.target.closest && e.target.closest(s);

  const onScroll = () => root.classList.toggle('scrolled', scrollY > 4);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const GLASS_DEF = 60;
  let glass = GLASS_DEF;
  try { const v = localStorage.getItem('tia-glass'); if (v !== null && v !== '' && isFinite(+v)) glass = Math.max(0, Math.min(100, +v)); } catch (e) {}
  const gf = () => glass <= 50 ? glass / 50 : 1 + (glass - 50) / 50 * .9;
  const setGlass = (x, save) => {
    glass = Math.max(0, Math.min(100, +x || 0));
    root.style.setProperty('--gi', gf().toFixed(3));
    if (save) store('tia-glass', glass === GLASS_DEF ? null : glass);
    fire('tia-glass');
  };
  root.style.setProperty('--gi', gf().toFixed(3));

  let raf = 0, tgt, px, py;
  const spot = (el, x, y) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (x - r.left) + 'px');
    el.style.setProperty('--my', (y - r.top) + 'px');
  };
  doc.addEventListener('pointermove', e => {
    const el = e.pointerType !== 'touch' && closest(e, '.glass, .lite');
    if (!el) return;
    tgt = el; px = e.clientX; py = e.clientY;
    raf = raf || requestAnimationFrame(() => { raf = 0; spot(tgt, px, py); });
  }, { passive: true });
  doc.addEventListener('pointerdown', e => {
    const el = e.pointerType === 'touch' && closest(e, '.glass, .lite');
    if (el) spot(el, e.clientX, e.clientY);
  }, { passive: true });

  const lens = $('#lens');
  if (lens && !reduce) doc.addEventListener('click', e => {
    if (!md3() && closest(e, '.tab')) lens.animate([{ scale: '1 1' }, { scale: '1.14 .86', offset: .35 }, { scale: '.97 1.04', offset: .7 }, { scale: '1 1' }], { duration: 620, easing: 'ease-out' });
  });

  const nav = $('.topnav');
  if (nav) {
    const pill = nav.querySelector('.nav-pill');
    if (pill) pill.addEventListener('animationend', e => { if (e.animationName === 'dropIn') pill.style.animation = 'none'; });
    const rest = nav.querySelector('.nav-rest');
    const measure = () => rest && !md3() && rest.style.setProperty('--rest-w', (rest.scrollWidth + 8) + 'px');
    let compact = false, dir = 0, lastY = scrollY, anchor = lastY;
    const set = v => { if (v !== compact) nav.classList.toggle('compact', compact = v); };
    const onScroll = () => {
      const y = Math.max(0, scrollY), d = Math.sign(y - lastY);
      if (d && d !== dir) { dir = d; anchor = lastY; }
      lastY = y;
      if (y <= 30) set(false);
      else if (dir > 0 && y - anchor > 40) set(true);
      else if (dir < 0 && anchor - y > 24) set(false);
    };
    addEventListener('scroll', onScroll, { passive: true });
    nav.addEventListener('click', e => { if (compact && closest(e, '.nav-pill')) { set(false); dir = 0; anchor = lastY; } });
    measure(); onFonts(measure); onWidth(measure); onScroll();
    doc.addEventListener('tia-mode', measure);
  }

  const note = $('#note');
  if (note) {
    const clip = note.querySelector('.note-clip'), text = note.querySelector('.note-text');
    const phrases = ['Not affiliated with Re-Logic.', 'Terraria is a registered trademark of Re-Logic.', 'Trademarks are the property of their respective owners.', 'Game materials copyright Re-Logic.'];
    let idx = 0;
    const fit = () => {
      const cs = getComputedStyle(note), avail = note.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      text.style.fontSize = '';
      let w = Math.ceil(text.getBoundingClientRect().width);
      if (w > avail) {
        text.style.fontSize = Math.max(10.5, parseFloat(getComputedStyle(text).fontSize) * avail / w) + 'px';
        w = Math.min(Math.ceil(text.getBoundingClientRect().width), Math.floor(avail));
      }
      clip.style.width = w + 'px';
    };
    const swap = () => {
      idx = (idx + 1) % phrases.length;
      if (reduce) { text.textContent = phrases[idx]; fit(); return; }
      const out = text.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: 280, easing: 'ease-in', fill: 'forwards' });
      out.onfinish = () => {
        text.textContent = phrases[idx]; fit(); out.cancel();
        text.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 180, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
      };
    };
    fit(); onFonts(fit); onWidth(fit);
    doc.fonts && doc.fonts.addEventListener && doc.fonts.addEventListener('loadingdone', fit);
    setInterval(() => { if (!doc.hidden) swap(); }, 5000);
  }

  const count = el => {
    const to = parseInt(el.dataset.count, 10), pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    if (reduce) { el.textContent = pre + to + suf; return; }
    let shown = -1;
    const t0 = performance.now();
    (function tick(now) {
      const k = Math.min((now - t0) / 1200, 1), v = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (v !== shown) el.textContent = pre + (shown = v) + suf;
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  };
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    e.target.querySelectorAll('[data-count]').forEach(count);
    io.unobserve(e.target);
  }), { threshold: 0.15 });
  $$('.reveal').forEach(el => io.observe(el));

  const btn = $('.settings-btn');
  if (btn) {
    const menu = Object.assign(doc.createElement('div'), { id: 'settings-menu', className: 'settings-menu', hidden: true });
    menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', 'Settings');
    menu.innerHTML =
      '<button class="light-toggle" type="button" role="switch" aria-checked="false"><span class="lever"><i></i></span><span>Light Mode</span></button>' +
      '<span class="sm-title" id="sm-ds-label">Design:</span><div class="sm-seg" role="radiogroup" aria-labelledby="sm-ds-label"><button type="button" role="radio" data-ds="glass">Glass</button><button type="button" role="radio" data-ds="md3">Material 3</button></div>' +
      '<div class="sm-pal-wrap"><span class="sm-title" id="sm-pal-label">Color:</span><div class="sm-pal" role="radiogroup" aria-labelledby="sm-pal-label">' +
      ['teal', 'yellow', 'blue', 'green', 'purple', 'pink'].map(c => `<button type="button" role="radio" data-ac="${c}" aria-label="${c[0].toUpperCase() + c.slice(1)}" title="${c[0].toUpperCase() + c.slice(1)}"></button>`).join('') +
      '</div></div>' +
      '<span class="sm-title" id="sm-wall-label">Wallpaper Style:</span>' +
      '<div class="sm-seg" role="radiogroup" aria-labelledby="sm-wall-label"><button type="button" role="radio" data-wall="26-style" aria-checked="true">26-Style</button><button type="button" role="radio" data-wall="27-style" aria-checked="false">27-Style</button></div>' +
      '<label class="sm-title" for="sm-glass">Glass Intensity: <span id="sm-glass-val">60</span>%</label>' +
      '<div class="sm-glass-wrap">' +
      '<span class="sm-glass-ic hi" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="7" width="13" height="13" rx="4"/><rect x="8" y="2" width="13" height="13" rx="4"/></svg></span>' +
      '<span class="sm-track"><input id="sm-glass" class="sm-range" type="range" min="0" max="100" step="1" value="60"></span>' +
      '<span class="sm-glass-ic lo" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="7" width="13" height="13" rx="4"/><rect x="8" y="2" width="13" height="13" rx="4"/></svg></span>' +
      '</div>';
    doc.body.appendChild(menu);
    const place = () => {
      const r = btn.getBoundingClientRect(), w = menu.offsetWidth;
      menu.style.left = Math.round(Math.max(8, Math.min(r.right - w, innerWidth - w - 8))) + 'px';
      menu.style.top = Math.round(r.bottom + 10) + 'px';
    };
    let closeT = 0;
    const CLOSE_MS = 200;
    const show = open => {
      clearTimeout(closeT);
      btn.setAttribute('aria-expanded', open);
      if (open) {
        menu.classList.remove('closing');
        menu.hidden = false;
        place();
      } else {
        if (menu.hidden) return;
        if (reduce) { menu.hidden = true; return; }
        menu.classList.add('closing');
        closeT = setTimeout(() => { menu.hidden = true; menu.classList.remove('closing'); }, CLOSE_MS);
      }
    };
    btn.addEventListener('click', () => show(menu.hidden || menu.classList.contains('closing')));
    doc.addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target) && !btn.contains(e.target)) show(false); });
    doc.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { show(false); btn.focus(); } });
    addEventListener('resize', () => { if (!menu.hidden) place(); });
    const navPill = $('.nav-pill');
    if (navPill && window.ResizeObserver) new ResizeObserver(() => { if (!menu.hidden) place(); }).observe(navPill);
    if (nav) new MutationObserver(() => { if (nav.classList.contains('compact')) show(false); }).observe(nav, { attributes: true, attributeFilter: ['class'] });

    const sw = menu.querySelector('.light-toggle'), radios = menu.querySelectorAll('[data-wall]');
    const markSw = () => sw.setAttribute('aria-checked', light());
    const markWall = () => radios.forEach(b => b.setAttribute('aria-checked', b.dataset.wall === wallStyle()));
    sw.addEventListener('click', () => {
      const on = root.classList.toggle('light');
      store('tia-light', on ? '1' : null);
      if (!on && /[?&]fx=low/.test(location.search)) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {} }
      markSw(); fire('tia-mode');
    });
    let wallT = 0;
    menu.addEventListener('click', e => {
      const b = closest(e, '.sm-seg button');
      if (b && !md3() && !reduce && b.getAttribute('aria-checked') !== 'true') b.parentNode.animate([{ scale: '1 1' }, { scale: '1.14 .86', offset: .35 }, { scale: '.97 1.04', offset: .7 }, { scale: '1 1' }], { duration: 620, easing: 'ease-out', pseudoElement: '::before' });
    }, true);
    radios.forEach(b => b.addEventListener('click', () => {
      const v = b.dataset.wall;
      radios.forEach(r => r.setAttribute('aria-checked', r === b));
      store('tia-wall', v === '27-style' ? v : null);
      clearTimeout(wallT);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        wallT = setTimeout(() => {
          if (v === '27-style') root.setAttribute('data-wall', v); else root.removeAttribute('data-wall');
          fire('tia-wall');
        });
      }));
    }));
    const gr = menu.querySelector('#sm-glass'), gv = menu.querySelector('#sm-glass-val');
    const showG = () => { gr.value = glass; gv.textContent = Math.round(glass); gr.style.setProperty('--f', glass / 100); };
    gr.addEventListener('input', () => { setGlass(gr.value, true); gv.textContent = gr.value; gr.style.setProperty('--f', gr.value / 100); });
    gr.addEventListener('dblclick', () => { setGlass(GLASS_DEF, true); showG(); });
    const ds = menu.querySelectorAll('[data-ds]'), theme = $('meta[name="theme-color"]');
    const markDs = () => {
      ds.forEach(b => b.setAttribute('aria-checked', (b.dataset.ds === 'md3') === md3()));
      if (theme) theme.content = md3() ? getComputedStyle(root).getPropertyValue('--bg').trim() : '#5cacfc';
    };
    ds.forEach(b => b.addEventListener('click', () => {
      const on = b.dataset.ds === 'md3';
      if (on) root.setAttribute('data-design', 'md3'); else root.removeAttribute('data-design');
      store('tia-design', on ? null : 'glass');
      markDs(); fire('tia-mode'); place();
    }));
    doc.addEventListener('pointerdown', e => {
      const el = md3() && !reduce && closest(e, '.btn, .ver:not(.off), .tab');
      if (!el) return;
      const r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2;
      const s = Object.assign(doc.createElement('span'), { className: 'ripple' });
      s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
      el.appendChild(s);
      s.animate([{ scale: 0, opacity: .18 }, { scale: 1, opacity: 0 }], 500).onfinish = () => s.remove();
    });
    const acs = menu.querySelectorAll('[data-ac]');
    const markAc = () => acs.forEach(b => b.setAttribute('aria-checked', b.dataset.ac === (root.getAttribute('data-accent') || 'teal')));
    acs.forEach(b => b.addEventListener('click', () => {
      const v = b.dataset.ac;
      if (v === 'teal') root.removeAttribute('data-accent'); else root.setAttribute('data-accent', v);
      store('tia-accent', v === 'teal' ? null : v);
      markAc();
    }));
    markSw(); markWall(); markDs(); markAc(); showG();
  }

  const CV = {
    a: [[0.251,0.0],[0.306,0.035],[0.347,0.109],[0.352,0.212],[0.325,0.305],[0.282,0.377],[0.235,0.441],[0.186,0.503],[0.138,0.565],[0.092,0.63],[0.05,0.704],[0.017,0.792],[0.001,0.892],[0.0,0.976]],
    b: [[0.591,0.0],[0.648,0.026],[0.701,0.074],[0.727,0.165],[0.701,0.256],[0.652,0.317],[0.598,0.362],[0.543,0.401],[0.487,0.436],[0.431,0.47],[0.375,0.504],[0.319,0.54],[0.263,0.578],[0.209,0.619],[0.156,0.667],[0.105,0.721],[0.059,0.787],[0.021,0.868],[0.001,0.967]],
    c: [[0.997,0.068],[0.962,0.153],[0.915,0.217],[0.864,0.27],[0.81,0.317],[0.756,0.361],[0.702,0.404],[0.648,0.446],[0.594,0.49],[0.54,0.536],[0.487,0.581],[0.436,0.637],[0.388,0.698],[0.345,0.77],[0.311,0.857],[0.295,0.958],[0.293,1.0]],
    d: [[1.0,0.063],[0.985,0.165],[0.949,0.249],[0.908,0.325],[0.864,0.397],[0.821,0.469],[0.779,0.544],[0.741,0.624],[0.708,0.713],[0.686,0.81],[0.674,0.914],[0.67,0.999]]
  };
  const away = (a, b) => { const dx = a[0] - b[0], dy = a[1] - b[1], d = Math.hypot(dx, dy) || 1; return [a[0] + dx / d * .5, a[1] + dy / d * .5]; };
  const LINES = {};
  for (const k in CV) { const p = CV[k], n = p.length; LINES[k] = [away(p[0], p[1]), ...p, away(p[n - 1], p[n - 2])]; }
  const trace = (g, p, move) => {
    g[move ? 'moveTo' : 'lineTo'](p[0][0], p[0][1]);
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
      g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
    }
  };

  function silk(g, W, H) {
    const T = g.getTransform(), k = T.a, S = Math.max(.6, Math.min(W / 1440, H / 810, 1.4));
    const fw = Math.min(1, Math.max(.58, W / H / 1.4)), X = W / fw, OX = -(1 - fw) / 2 * X;
    const stops = (r, st) => { st.forEach(([o, c]) => r.addColorStop(o, c)); return r; };
    const lin = (x0, y0, x1, y1, st) => stops(g.createLinearGradient(x0, y0, x1, y1), st);
    const blob = (x, y, r, rgb, a) => stops(g.createRadialGradient(x, y, 0, x, y, r), [[0, `rgba(${rgb},${a})`], [.55, `rgba(${rgb},${a * .45})`], [1, `rgba(${rgb},0)`]]);
    const rim = a => [[14, `rgba(36,24,16,${a * .07})`], [10, `rgba(255,246,232,${a * .14})`], [5.5, `rgba(228,219,205,${a * .8})`], [1.8, `rgba(255,253,248,${a})`]];
    const path = name => { g.beginPath(); trace(g, LINES[name], true); };
    const sheet = (name, base, layers, sh, glow, rimA) => {
      g.save(); g.translate(OX, 0); g.scale(X, H);
      path(name); g.lineTo(-1, 3); g.lineTo(-1, -1); g.closePath();
      g.shadowColor = sh[0]; g.shadowBlur = sh[1] * S * k; g.shadowOffsetX = sh[2] * S * k; g.shadowOffsetY = sh[3] * S * k;
      g.fillStyle = base; g.fill();
      g.shadowColor = 'transparent';
      layers.forEach(f => { g.fillStyle = f; g.fill(); });
      g.save(); g.clip();
      glow.forEach(([w, bl, c]) => {
        g.save(); g.translate(-3, 0); path(name); g.setTransform(T);
        g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#000'; g.lineWidth = w * S;
        g.shadowColor = c; g.shadowBlur = bl * S * k; g.shadowOffsetX = 3 * X * k; g.shadowOffsetY = 0;
        g.stroke(); g.restore();
      });
      g.restore();
      path(name); g.setTransform(T); g.lineJoin = g.lineCap = 'round';
      rim(rimA).forEach(([w, c]) => { g.strokeStyle = c; g.lineWidth = w * S; g.stroke(); });
      g.restore();
    };
    g.save(); g.translate(OX, 0); g.scale(X, H);
    [lin(.95, .3, .8, 1, [[0, '#e0dcd7'], [.45, '#c4c3c1'], [1, '#6c7889']]), blob(.97, .02, .12, '236,226,214', .8), blob(.76, 1.02, .3, '56,70,92', .6)].forEach(f => { g.fillStyle = f; g.fillRect(-1, -1, 4, 4); });
    g.restore();
    sheet('d', lin(.5, .62, .8, .38, [[0, '#4f4a60'], [.5, '#8f8a9c'], [1, '#c6c1c0']]),
      [blob(.34, .96, .34, '38,34,60', .95), blob(.62, .94, .26, '128,144,168', .8), blob(.45, .74, .16, '58,56,82', .6), blob(.8, .52, .14, '214,208,208', .5)],
      ['rgba(18,20,34,.55)', 46, 22, 0], [[50, 70, 'rgba(206,206,224,.42)']], .85);
    sheet('c', lin(.6, .3, .2, 1, [[0, '#d6cec5'], [.5, '#cdbfae'], [1, '#948f94']]),
      [blob(.04, .93, .3, '48,38,32', .95), blob(.12, .74, .2, '112,88,64', .7), blob(.26, .64, .2, '120,98,76', .55), blob(.08, .93, .14, '46,36,30', .6), blob(.24, 1.02, .2, '150,134,148', .75),
       blob(.8, .06, .3, '58,50,50', .9), blob(.97, .03, .1, '232,224,214', .75), blob(.76, .36, .16, '150,140,136', .5)],
      ['rgba(24,18,22,.4)', 36, 10, 10], [[60, 80, 'rgba(228,222,216,.5)']], .95);
    sheet('b', '#5f4b3e',
      [blob(.68, .2, .22, '240,232,222', .95), blob(.55, .36, .16, '236,226,214', .7), blob(.1, .66, .13, '196,164,112', .65), blob(.46, .12, .2, '88,70,58', .6)],
      ['rgba(28,20,14,.7)', 70, 12, 26], [[80, 110, 'rgba(242,234,224,.62)'], [26, 36, 'rgba(250,244,234,.45)']], .95);
    sheet('a', lin(0, 0, .36, .2, [[0, '#7a5f47'], [.5, '#a58b70'], [1, '#d6cdbd']]),
      [blob(0, .5, .34, '204,168,108', .9), blob(.2, .5, .16, '242,232,210', .8), blob(.1, .18, .3, '118,88,62', .55)],
      ['rgba(34,22,12,.55)', 50, 16, 10], [[64, 90, 'rgba(244,236,220,.55)'], [24, 34, 'rgba(250,244,232,.5)']], 1);
  }

  function waves(g, W, H) {
    const k = g.getTransform().a, T = g.getTransform(), S = Math.max(.6, Math.min(W / 1440, H / 810, 1.4));
    const fw = Math.min(1, Math.max(.58, W / H / 1.4)), X = W / fw, OX = -(1 - fw) / 2 * X;
    const stops = (r, st) => { st.forEach(([o, c]) => r.addColorStop(o, c)); return r; };
    const lin = (x0, y0, x1, y1, st) => stops(g.createLinearGradient(x0, y0, x1, y1), st);
    const glow = (x, y, rx, ry, rgb, a) => {
      g.save(); g.translate(x, y); g.scale(rx, ry);
      g.fillStyle = stops(g.createRadialGradient(0, 0, 0, 0, 0, 1), [[0, `rgba(${rgb},${a})`], [.5, `rgba(${rgb},${a * .55})`], [1, `rgba(${rgb},0)`]]);
      g.fillRect(-1, -1, 2, 2); g.restore();
    };
    const path = d => {
      g.beginPath(); g.moveTo(d[0], d[1]);
      for (let i = 2; i < d.length; i += 6) g.bezierCurveTo(...d.slice(i, i + 6));
    };
    const sheet = (edge, close, fill, lights, shade) => {
      g.save(); path(edge); close.forEach(([x, y]) => g.lineTo(x, y)); g.closePath();
      g.shadowColor = `rgba(0,45,150,${shade})`; g.shadowBlur = 34 * S * k; g.shadowOffsetY = -4 * S * k;
      g.fillStyle = fill; g.fill();
      g.shadowColor = 'transparent'; g.clip();
      lights.forEach(l => glow(...l));
      g.restore();
    };
    const rim = (edge, a, fade) => {
      g.save(); path(edge); g.setTransform(T); g.lineCap = 'round';
      [[16, .06], [8, .12], [3.5, .25], [1.4, .85]].forEach(([w, o]) => {
        g.lineWidth = w * S;
        g.strokeStyle = fade ? stops(g.createLinearGradient(0, 0, W, 0), fade.map(([p, v]) => [p, `rgba(225,246,255,${v * o * a})`])) : `rgba(225,246,255,${o * a})`;
        g.stroke();
      });
      g.restore();
    };
    const BR = [[1700, 960], [-30, 960]];
    const hill = [-20, 402, 40, 372, 100, 366, 165, 368, 290, 374, 390, 450, 550, 450, 640, 450, 700, 420, 780, 380];
    const band = [-20, 576, 170, 565, 420, 490, 640, 455, 800, 420, 950, 380, 1100, 330];
    const lip = [-20, 842, 250, 765, 420, 665, 640, 445, 850, 260, 1040, 105, 1262, -8];
    const fold = [330, 690, 520, 590, 800, 455, 1060, 285, 1260, 160, 1450, 100, 1690, 90];
    const swell = [200, 765, 470, 620, 760, 620, 1000, 440, 1130, 340, 1240, 325, 1365, 325, 1500, 325, 1610, 358, 1690, 385];
    const domeL = [-20, 845, 140, 800, 260, 715, 420, 715, 610, 715, 770, 830, 865, 960];
    const domeR = [1195, 960, 1300, 730, 1470, 535, 1690, 440];

    g.save(); g.translate(OX, 0); g.scale(X / 1672, H / 941);
    g.fillStyle = lin(0, 0, 0, 470, [[0, '#4a9cf6'], [.3, '#6fb6fa'], [.55, '#93ccfb'], [.78, '#b5ddfc'], [1, '#c2e4fd']]);
    g.fillRect(-20, -20, 1720, 980);
    sheet(hill, [[1700, 380], ...BR], lin(0, 370, 0, 640, [[0, '#62cbe8'], [.3, '#22b6e8'], [1, '#079cf4']]),
      [[120, 455, 250, 110, '12,170,225', .9], [430, 455, 210, 70, '186,226,250', .9], [20, 385, 160, 60, '130,218,232', .6]], 0);
    sheet(band, [[1700, 330], ...BR], lin(0, 500, 0, 850, [[0, '#22b0fa'], [.2, '#0670e6'], [.42, '#0589ee'], [.62, '#2aaefa'], [.85, '#0a7cec'], [1, '#0455d8']]),
      [[0, 640, 260, 90, '0,166,240', .9], [330, 600, 320, 70, '0,92,226', .7]], .18);
    sheet(lip, [[1700, -20], ...BR], lin(1420, 40, 760, 560, [[0, '#63baf4'], [.35, '#7ac1f1'], [.62, '#4aa6f2'], [.82, '#0f78ec'], [1, '#0456e2']]),
      [[1640, 20, 300, 130, '160,232,240', .85], [790, 380, 330, 170, '188,222,250', .95], [1030, 260, 260, 130, '160,208,236', .7], [1270, 30, 260, 130, '90,180,244', .6], [520, 640, 260, 130, '0,70,214', .8]], .14);
    sheet(fold, [[1700, 960], [600, 960]], lin(1500, 90, 1230, 520, [[0, '#70d2f2'], [.2, '#3cc0f4'], [.42, '#0b8cf0'], [.68, '#0160e2'], [1, '#0047cf']]),
      [[1680, 150, 360, 130, '0,206,240', .9], [1250, 230, 330, 70, '150,206,240', .55], [800, 500, 380, 120, '0,66,220', .95], [1620, 320, 260, 90, '0,76,212', .8]], .24);
    sheet(swell, [[1700, 960], [200, 960]], lin(1330, 320, 1060, 941, [[0, '#3f9ffa'], [.22, '#1f85f4'], [.5, '#0666e4'], [.78, '#0047cc'], [1, '#0036bc']]),
      [[1230, 415, 390, 190, '108,192,252', .95], [960, 540, 300, 150, '86,170,248', .7], [430, 730, 360, 120, '62,148,232', .95], [640, 610, 330, 60, '0,66,212', .75], [1060, 950, 420, 220, '0,44,184', .7]], .3);
    rim(lip, 1, [[0, .9], [.3, .65], [.55, 1], [1, .7]]);
    rim(fold, .6, [[0, 0], [.35, .1], [.6, .8], [1, .7]]);
    rim(swell, .42, [[0, 0], [.45, 0], [.7, 1], [1, .8]]);
    sheet(domeL, [[-30, 960]], lin(0, 780, 760, 960, [[0, '#acd9e6'], [.3, '#6dbbe4'], [.62, '#2f93e4'], [1, '#146ee6']]),
      [[330, 740, 280, 120, '170,218,240', .7], [640, 960, 300, 170, '20,104,224', .7]], .3);
    sheet(domeR, [[1700, 960]], lin(1640, 460, 1360, 920, [[0, '#c4e5f8'], [.35, '#7cc0f2'], [.75, '#4b9eee'], [1, '#2f86ea']]),
      [[1640, 480, 200, 130, '220,240,250', .8], [1660, 850, 260, 220, '86,166,238', .8]], .3);
    rim(domeL, .75);
    rim(domeR, .75);
    g.restore();
  }

  const wall = $('.wall');
  let silkCv = null, rt = 0, lw = 0;
  const paintSilk = () => {
    const r = wall.getBoundingClientRect(), W = Math.max(2, r.width), H = Math.max(2, r.height);
    if (!silkCv) {
      silkCv = Object.assign(doc.createElement('canvas'), { className: 'silk' });
      silkCv.setAttribute('aria-hidden', 'true');
      wall.insertBefore(silkCv, wall.querySelector('.scrim'));
    }
    const d = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2);
    silkCv.width = Math.round(W * d); silkCv.height = Math.round(H * d);
    const g = silkCv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    (wallStyle() === '27-style' ? silk : waves)(g, W, H); lw = W;
  };
  if (wall) {
    doc.addEventListener('tia-wall', paintSilk);
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (coarse && wall.getBoundingClientRect().width === lw) return; paintSilk(); }, 120); });
    paintSilk();
  }

  const MAT = [
    ['.nav-pill',    { bezel: 12, str: 9,  curve: 1.7, disp: .020, sat: 1.35 }],
    ['.btn',         { bezel: 16, str: 14, curve: 2.0, disp: .024,  sat: 1.40 }],
    ['.widget',      { bezel: 30, str: 24, curve: 2.6, disp: .020,  sat: 1.45 }],
    ['.card',        { bezel: 28, str: 22, curve: 2.6, disp: .020,  sat: 1.45 }],
    ['.panel',       { bezel: 34, str: 16, curve: 3.0, disp: .016,  sat: 1.40 }],
    ['.creator',     { bezel: 24, str: 14, curve: 2.6, disp: .016,  sat: 1.40 }],
    ['.search-wrap', { bezel: 12, str: 8,  curve: 1.8, disp: .020,  sat: 1.35 }],
    ['.segmented',   { bezel: 12, str: 8,  curve: 1.8, disp: .020,  sat: 1.35 }],
    ['.dock',        { bezel: 14, str: 10, curve: 2.0, disp: .020,  sat: 1.35 }],
    ['.note',        { bezel: 12, str: 8,  curve: 1.8, disp: .016,  sat: 1.35 }]
  ];
  const DEF = { bezel: 20, str: 14, curve: 2.2, disp: .020, sat: 1.40 };
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uWall, uSoft; uniform float uFrost; uniform vec2 uRes, uView, uPtr; uniform float uDpr, uRadius, uScroll, uBlur, uMag, uPress;
uniform vec4 uRect, uM1; uniform vec2 uM2;
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
vec3 wall(vec2 p){ return texture2D(uWall, clamp((p - vec2(0., uScroll)) / uView, 0., 1.)).rgb; }
vec3 soft(vec2 p){ return texture2D(uSoft, clamp((p - vec2(0., uScroll)) / uView, 0., 1.)).rgb; }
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
  float dp = length(p - uPtr), cur = exp(-dp * dp / (2. * 110. * 110.));
  float bend = mix(pow(t, uM1.z + 1.), 1. - sqrt(max(1. - t * t, 0.)), .75);
  float sh = uM1.y * bend * (1. + .15 * cur);
  vec2 lens = -(q / hb) * min(min(hb.x, hb.y), 80.) * .15 * uMag;
  vec2 dr = lens - n * sh * (1. + uM1.w * 4.), dg = lens - n * sh, db = lens - n * sh * (1. - uM1.w * 4.);
  float br = uBlur * (1. - .7 * t * t) * (1. - .25 * uPress);
  vec3 col = vec3(0.);
  for (int i = 0; i < 24; i++) {
    float fi = float(i), an = fi * 2.39996;
    vec2 o = p + vec2(cos(an), sin(an)) * br * sqrt((fi + .5) / 24.);
    col += vec3(wall(o + dr).r, wall(o + dg).g, wall(o + db).b);
  }
  col /= 24.;
  col = mix(col, vec3(soft(p + dr).r, soft(p + dg).g, soft(p + db).b), uFrost);
  float l = dot(col, vec3(.299, .587, .114));
  col = mix(vec3(l), col, uM2.y);
  vec2 mid = uRect.xy + uRect.zw * .5, arm = uRect.zw * .3;
  vec3 under = (wall(mid) + wall(mid + arm) + wall(mid - arm) + wall(mid + vec2(arm.x, -arm.y)) + wall(mid + vec2(-arm.x, arm.y))) / 5.;
  float amb = dot(under, vec3(.299, .587, .114));
  col *= 1. - .14 * smoothstep(.50, .80, amb);
  col = mix(col, vec3(1.), .07 * (1. - smoothstep(.20, .55, amb)));
  col = mix(col, vec3(1.), uPress * (.04 + .12 * t));
  col *= 1. + .12 * t * t * dot(n, vec2(-.45, -.89));
  col *= 1. - .07 * smoothstep(1.2, 2.5, depth) * (1. - smoothstep(3., 9., depth));
  vec3 base = mix(wall(p + dg), soft(p + dg), uFrost);
  vec3 edge = mix(vec3(dot(base, vec3(.299, .587, .114))), base, 1.2) * 1.1 + .08;
  float rim = 1. - smoothstep(.4, 1.3, abs(depth - .8));
  float lit = dot(n, vec2(-.45, -.89));
  col = mix(col, clamp(edge, 0., 1.), rim * clamp(.28 + .34 * max(lit, 0.) + .10 * max(-lit, 0.) + .20 * cur + .20 * uPress, 0., 1.));
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .004 * uFrost;
  col = clamp(col, 0., 1.);
  gl_FragColor = vec4(col * a, a);
}`;

  function startGL() {
    const cv = Object.assign(doc.createElement('canvas'), { id: 'lgl' });
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;z-index:0;pointer-events:none';
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    const mk = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (gl.getShaderParameter(s, gl.COMPILE_STATUS)) return s;
      console.warn(gl.getShaderInfoLog(s));
    };
    const vs = mk(gl.VERTEX_SHADER, VS), fs = mk(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ['uWall', 'uRes', 'uView', 'uPtr', 'uDpr', 'uRadius', 'uScroll', 'uBlur', 'uFrost', 'uSoft', 'uMag', 'uPress', 'uRect', 'uM1', 'uM2'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
    [1, 0].forEach(unit => {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([p, v]) => gl.texParameteri(gl.TEXTURE_2D, p, v));
    });
    gl.uniform1i(U.uSoft, 1);
    gl.uniform1i(U.uWall, 0);
    gl.enable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    wall.after(cv);
    root.classList.add('mgl');

    let alive = true, fr = 0, hold = 0, W = 0, H = 0, CH = 0, dpr = 1, list = [], dirty = true, shown = false, lastKey = '';
    const ptr = { x: -1e4, y: -1e4 };
    const bodyH = () => Math.ceil(doc.body.getBoundingClientRect().height);

    function frost(src) {
      const w = Math.max(2, Math.ceil(src.width / 4)), h = Math.max(2, Math.ceil(src.height / 4)), R = 8;
      const c = Object.assign(doc.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d');
      g.drawImage(src, 0, 0, w, h);
      const img = g.getImageData(0, 0, w, h);
      let a = img.data, b = new Uint8ClampedArray(a);
      const pass = (lines, len, step, jump) => {
        for (let l = 0; l < lines; l++) for (let ch = 0; ch < 3; ch++) {
          const o = l * jump + ch, at = i => a[o + Math.max(0, Math.min(len - 1, i)) * step];
          let sum = 0;
          for (let i = -R; i <= R; i++) sum += at(i);
          for (let i = 0; i < len; i++) { b[o + i * step] = sum / (2 * R + 1); sum += at(i + R + 1) - at(i - R); }
        }
        [a, b] = [b, a];
      };
      for (let n = 0; n < 3; n++) { pass(h, w, 4, w * 4); pass(w, h, w * 4, 4); }
      img.data.set(a);
      g.putImageData(img, 0, 0);
      return c;
    }

    function paintWall() {
      const k = 1, wc = Object.assign(doc.createElement('canvas'), { width: Math.max(2, Math.ceil(W * k)), height: Math.max(2, Math.ceil(H * k)) });
      const g = wc.getContext('2d'); g.scale(k, k);
      const s27 = wallStyle() === '27-style';
      (s27 ? silk : waves)(g, W, H);
      const sg = g.createLinearGradient(0, 0, 0, H);
      sg.addColorStop(0, s27 ? 'rgba(30,20,12,.30)' : 'rgba(8,34,68,.24)'); sg.addColorStop(1, s27 ? 'rgba(30,20,12,.38)' : 'rgba(8,34,68,.18)');
      g.fillStyle = sg; g.fillRect(0, 0, W, H);
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, wc);
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, frost(wc));
    }

    const collect = () => {
      if (!alive) return;
      list = $$('.glass:not(.nav-pill)').map(el => ({
        el, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0,
        m: Object.assign({}, DEF, (MAT.find(([s]) => el.matches(s)) || [0, {}])[1])
      }));
      dirty = true; wake();
    };
    const resize = () => {
      if (!alive) return;
      const vr = wall.getBoundingClientRect();
      W = vr.width; H = vr.height; CH = Math.max(2, bodyH());
      dpr = Math.max(.75, Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2, 4096 / CH));
      cv.style.height = CH + 'px';
      cv.width = Math.round(W * dpr); cv.height = Math.round(CH * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
      paintWall(); collect();
    };

    function draw() {
      const sy = scrollY || 0, M = 500, k0 = glass / 50;
      const vis = [], key = [ptr.x | 0, ptr.y | 0, sy | 0, glass];
      for (const it of list) {
        const rc = it.el.getBoundingClientRect();
        if (rc.width < 2 || rc.bottom < -M || rc.top > H + M || rc.right < 0 || rc.left > W) continue;
        it.press = it.el.matches('.btn:active, .dock:active') ? 1 : 0;
        vis.push([it, rc]); key.push(it.press, rc.left.toFixed(1), rc.top.toFixed(1), rc.width.toFixed(1), rc.height.toFixed(1));
      }
      const k = key.join(',');
      if (k === lastKey && !dirty) return false;
      lastKey = k; dirty = false;
      gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST);
      gl.uniform2f(U.uRes, cv.width, cv.height); gl.uniform2f(U.uView, W, H); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uScroll, sy); gl.uniform1f(U.uBlur, 24 - .2 * glass);
      gl.uniform2f(U.uPtr, ptr.x, ptr.y);
      gl.uniform1f(U.uFrost, Math.max(0, 1 - glass / 60));
      gl.uniform1f(U.uMag, k0);
      for (const [it, rc] of vis) {
        const m = it.m, sc = it.el.offsetWidth ? rc.width / it.el.offsetWidth : 1;
        gl.uniform4f(U.uRect, rc.left, rc.top + sy, rc.width, rc.height);
        gl.uniform1f(U.uRadius, it.r * sc);
        gl.uniform1f(U.uPress, it.press);
        gl.uniform4f(U.uM1, m.bezel * sc * (.7 + .3 * k0), m.str * sc * k0 * 1.35, m.curve, m.disp * Math.min(k0, 1));
        gl.uniform2f(U.uM2, 0, 1 + (m.sat - 1) * .6);
        const x0 = Math.max(0, Math.floor((rc.left - 2) * dpr)), x1 = Math.min(cv.width, Math.ceil((rc.right + 2) * dpr));
        const y0 = Math.max(0, Math.floor((CH - rc.bottom - sy - 2) * dpr)), y1 = Math.min(cv.height, Math.ceil((CH - rc.top - sy + 2) * dpr));
        gl.scissor(x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (!shown) { shown = true; root.classList.add('gl'); }
      return true;
    }

    const frame = t => {
      fr = 0;
      if (!alive) return;
      if (draw()) hold = t + 300;
      if (t < hold) fr = requestAnimationFrame(frame);
    };
    const wake = () => {
      hold = performance.now() + 300;
      if (alive && !fr) fr = requestAnimationFrame(frame);
    };
    const WAKE = ['scroll', 'pointerover', 'pointerout', 'pointerdown', 'pointerup', 'pointercancel', 'focusin', 'focusout', 'input', 'transitionrun', 'transitionstart', 'transitionend', 'transitioncancel', 'animationstart', 'animationend'];
    const cleanup = () => { alive = false; root.classList.remove('gl', 'mgl'); cv.remove(); };
    const onLost = e => { e.preventDefault(); cleanup(); };
    const onMove = e => { if (e.pointerType !== 'touch') { ptr.x = e.clientX; ptr.y = e.clientY; } wake(); };
    const onLeave = () => { ptr.x = ptr.y = -1e4; wake(); };
    let rzT = 0, moT = 0, hT = 0, lastRW = innerWidth;
    const onResize = () => {
      if (coarse && innerWidth === lastRW) return;
      lastRW = innerWidth; clearTimeout(rzT); rzT = setTimeout(resize, 120);
    };
    const onWall = () => { paintWall(); dirty = true; wake(); };
    const onGlass = () => { dirty = true; wake(); };
    doc.addEventListener('tia-glass', onGlass);
    doc.addEventListener('tia-wall', onWall);
    cv.addEventListener('webglcontextlost', onLost);
    addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerleave', onLeave);
    addEventListener('resize', onResize);
    const mo = new MutationObserver(() => { clearTimeout(moT); moT = setTimeout(collect, 60); });
    mo.observe(doc.body, { childList: true, subtree: true });
    const ro = window.ResizeObserver && new ResizeObserver(() => {
      if (Math.abs(bodyH() - CH) <= 2) return;
      clearTimeout(hT); hT = setTimeout(resize, 100);
    });
    if (ro) ro.observe(doc.body);
    onFonts(resize);
    WAKE.forEach(n => doc.addEventListener(n, wake, { capture: true, passive: true }));
    resize();

    return () => {
      cancelAnimationFrame(fr); WAKE.forEach(n => doc.removeEventListener(n, wake, { capture: true })); clearTimeout(rzT); clearTimeout(moT); clearTimeout(hT);
      removeEventListener('pointermove', onMove); root.removeEventListener('pointerleave', onLeave);
      removeEventListener('resize', onResize); doc.removeEventListener('tia-wall', onWall); doc.removeEventListener('tia-glass', onGlass);
      mo.disconnect(); if (ro) ro.disconnect();
      cleanup();
      const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
    };
  }

  let stopGL = null;
  const sync = () => {
    if (light() || noGL || md3()) { if (stopGL) { stopGL(); stopGL = null; } return; }
    if (!stopGL && wall) stopGL = startGL() || null;
  };
  doc.addEventListener('tia-mode', sync);
  sync();

  const dock = $('.dock'), track = dock && dock.querySelector('.dock-track');
  const pages = track ? track.querySelectorAll('.dock-page') : [], dots = $$('.dock-dots button');
  if (pages.length > 1) {
    const mq = matchMedia('(max-width: 520px)');
    let idx = 0, w0 = 0, w1 = 0, drag = null, moved = false;
    const paint = p => {
      dock.style.width = (w0 + (w1 - w0) * p) + 'px';
      track.style.transform = 'translateX(' + (-w0 * p) + 'px)';
    };
    const mark = i => dots.forEach((d, k) => d.classList.toggle('on', k === i));
    const go = i => { idx = i; dock.classList.remove('dragging'); paint(i); mark(i); };
    const layout = () => {
      if (!mq.matches) { dock.style.width = ''; track.style.transform = ''; return; }
      w0 = pages[0].offsetWidth; w1 = pages[1].offsetWidth;
      dock.classList.add('dragging'); paint(idx);
      requestAnimationFrame(() => dock.classList.remove('dragging'));
    };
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
        drag.on = moved = true; dock.classList.add('dragging');
        try { dock.setPointerCapture(e.pointerId); } catch (_) {}
      }
      drag.dx = dx; drag.last = Math.min(1, Math.max(0, drag.p - dx / w0));
      paint(drag.last);
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      if (!d.on) return;
      go(Math.abs(d.dx) > 28 ? (d.dx < 0 ? 1 : 0) : (d.last > .5 ? 1 : 0));
      setTimeout(() => { moved = false; }, 0);
    };
    dock.addEventListener('pointerup', end);
    dock.addEventListener('pointercancel', end);
    dock.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
    dock.addEventListener('focusin', e => {
      if (!mq.matches) return;
      const pg = closest(e, '.dock-page'), k = pg ? [...pages].indexOf(pg) : -1;
      dock.scrollLeft = 0;
      if (k > -1 && k !== idx) go(k);
    });
    addEventListener('resize', layout);
    mq.addEventListener && mq.addEventListener('change', layout);
    layout(); mark(0);
  }
})();