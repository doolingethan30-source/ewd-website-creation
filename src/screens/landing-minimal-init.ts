// @ts-nocheck
/* eslint-disable */
/* Behaviour for the minimalist home page (ported from the approved preview). `L` tracks listeners, timers, rAF and observers so unmounting cleans up. */
export function initLanding(host, TR) {
  host.classList.add('js');

  var $ = function (s, r) { return (r || host).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || host).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* flow wave: moving line field (canvas port of the app's FlowWave), page-wide plus inside the dark block */
  (function () {
    var T = [{ cv: $('#wave'), fixed: true, page: true }, { cv: $('#wave2'), dark: true, fixed: true }], small = window.innerWidth < 700, L = small ? 34 : 46, S = small ? 72 : 120, px = 0, py = 0, tx = 0, ty = 0, t0 = performance.now(), vis = true;
    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      T.forEach(function (o) { o.W = o.fixed ? innerWidth : o.cv.clientWidth; o.H = o.fixed ? innerHeight : o.cv.clientHeight; o.cv.width = o.W * dpr; o.cv.height = o.H * dpr; o.cx = o.cv.getContext('2d'); o.cx.setTransform(dpr, 0, 0, dpr, 0, 0); });
    }
    function nz(x, y) { return Math.sin(x * 1.7 + Math.sin(y * 2.3)) * .5 + Math.sin(x * .9 - y * 1.9 + 1.3) * .5; }
    function draw(o, now) {
      var cx = o.cx, W = o.W, H = o.H, t = (reduce ? 4 : (now - t0) / 1000 * .5) + scrollY * .0016,
        dark = o.dark || (root.classList.contains('dark'));
      cx.clearRect(0, 0, W, H); cx.lineWidth = 1; cx.lineJoin = 'round';
      var cy = o.fixed ? H * .55 : H * .5 + (innerHeight / 2 - (o.cv.getBoundingClientRect().top + H / 2)) * .12, span = Math.min(innerHeight * .5, 340), amp = Math.min(innerHeight * .09, 70);
      for (var l = 0; l < L; l++) {
        var k = l / (L - 1), y0 = cy + (k - .5) * span, a = (.1 + .5 * k * k) * (o.dark ? .8 : dark ? .55 : .6);
        cx.beginPath();
        for (var s = 0; s < S; s++) {
          var u = s / (S - 1), x = u * W, X = (u - .5) * 22 * .42;
          var n = nz(X * .35 + t * .15, l * .08 - t * .05), w = Math.sin(X + t + l * .22) * .6 + Math.sin(X * .5 - t * .7 + l * .11) * .4;
          var pull = Math.exp(-Math.pow(u - (.5 + px * .4), 2) * 28) * py * .6;
          var y = y0 + (w + n * .9 + pull) * amp * (.5 + k * .5);
          s ? cx.lineTo(x, y) : cx.moveTo(x, y);
        }
        var g = Math.round(k * 100);
        cx.strokeStyle = dark ? (l % 6 === 0 && k > .35 ? 'rgba(235,245,240,' + (a * .55).toFixed(3) + ')' : 'rgba(57,255,122,' + a.toFixed(3) + ')') : 'color-mix(in srgb, #0B7A3B ' + (100 - g) + '%, #39FF7A ' + g + '%)';
        cx.globalAlpha = dark ? 1 : a; cx.stroke();
      }
      cx.globalAlpha = 1;
    }
    var sc = $('#showcase');
    function shown(o) {
      if (o.page) { var r = sc.getBoundingClientRect(); return !(r.top <= 0 && r.bottom >= innerHeight); }
      var q = o.cv.parentNode.getBoundingClientRect(); return q.bottom > 0 && q.top < innerHeight;
    }
    function frame(now) { if (vis) T.forEach(function (o) { if (shown(o)) draw(o, now); }); TR.raf(frame); }
    size(); TR.on(window, 'resize', size);
    if (!reduce) {
      TR.on(window, 'pointermove', function (e) { tx = e.clientX / innerWidth * 2 - 1; ty = 1 - clamp(e.clientY / innerHeight, 0, 1) * 2; });
      TR.on(document, 'visibilitychange', function () { vis = !document.hidden; });
      (function pt() { px += (tx - px) * .06; py += (ty - py) * .06; TR.raf(pt); })();
      TR.raf(frame);
    } else T.forEach(function (o) { draw(o, 0); });
  })();


  var root = document.documentElement;

  /* mobile menu */
  var mm = $('#mmenu'), mb = $('#menuBtn');
  function setMenu(o) { mm.classList.toggle('open', o); mb.setAttribute('aria-expanded', String(o)); }
  mb.addEventListener('click', function () { setMenu(!mm.classList.contains('open')); });
  mm.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  TR.on(document, 'keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  TR.on(window, 'scroll', function () { if (mm.classList.contains('open') && Math.abs(window.scrollY - (mm._y || 0)) > 120) setMenu(false); }, { passive: true });
  mb.addEventListener('click', function () { mm._y = window.scrollY; });

  /* nav border + preview bar */
  var nav = $('#nav');

  /* reveal on enter */
  if ('IntersectionObserver' in window) {
    var io = TR.io(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    $$('.rv').forEach(function (el) { io.observe(el); });
  } else { $$('.rv').forEach(function (el) { el.classList.add('in'); }); }

  /* try it: hand the description straight to the real builder */
  var input = $('#prompt');
  $$('#chips .chip').forEach(function (c) { c.addEventListener('click', function () { input.value = c.textContent; input.focus(); }); });
  $('#tryForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var text = input.value.trim() || input.placeholder;
    try { sessionStorage.setItem('ewd:pending-prompt', text); } catch (x) {}
    $('#cta1').click();
  });

  /* pinned story: scroll position drives the step */
  var story = $('#story') || $('.story'), stage = $('#stage'), texts = $$('#texts .t'), dots = $$('#dots button');
  var typed = $('#typed'), full = 'A neighbourhood bakery in Durban called Salt & Flour', typeI = 0, typeT = null;
  var heads = ['Fresh bread, baked before sunrise', 'Fresh bread, baked every morning in Durban'], headT = null;
  var urls = ['app.ewdmarketing.co.za / new', 'app.ewdmarketing.co.za / new', 'app.ewdmarketing.co.za / editor', 'saltandflour.ewdmarketing.co.za'];
  var cur = -1;
  function typeStart() { clearInterval(typeT); typeI = 0; typed.textContent = ''; typeT = TR.iv(function () { typeI++; typed.textContent = full.slice(0, typeI); if (typeI >= full.length) clearInterval(typeT); }, 36); }
  function setHead(i) { clearInterval(headT); var a = $('#headline'), p = $('#panelTxt'), t = heads[i], n = 0; if (reduce) { a.textContent = p.textContent = t; return; } headT = TR.iv(function () { n++; a.textContent = p.textContent = t.slice(0, n); if (n >= t.length) clearInterval(headT); }, 22); }
  function setStep(s) {
    if (s === cur) return; var prev = cur; cur = s;
    stage.dataset.step = s; $('#urlTxt').textContent = urls[s];
    texts.forEach(function (t, i) { t.classList.toggle('on', i === s); });
    if (s === 0) { if (reduce) { typed.textContent = full; } else typeStart(); }
    if (s === 2 && prev !== 2) setHead(1);
    if (s < 2 && prev >= 2) { clearInterval(headT); $('#headline').textContent = $('#panelTxt').textContent = heads[0]; }
  }
  typed.textContent = full; /* complete at rest */
  var wordEls = [], stmt = $('#stmt');
  stmt.innerHTML = stmt.textContent.trim().split(/\s+/).map(function (w) { return '<span class="wd">' + w + '</span>'; }).join(' ');
  wordEls = $$('.wd', stmt);
  function frame() {
    var y = window.scrollY, vh = window.innerHeight;
    nav.classList.toggle('scrolled', y > 8);
    var r = story.getBoundingClientRect(), total = story.offsetHeight - vh, p = clamp(-r.top / total, 0, .9999);
    if (!reduce || true) {
      var s = clamp(Math.floor(p * 4), 0, 3);
      if (r.top < vh && r.bottom > 0) setStep(s);
      dots.forEach(function (d, i) { d.style.setProperty('--f', clamp(p * 4 - i, 0, 1)); });
      var enter = clamp(1 - r.top / vh, 0, 1);
      stage.style.setProperty('--rx', ((1 - enter) * 10).toFixed(2) + 'deg');
      stage.style.setProperty('--sc', (.9 + enter * .1).toFixed(3));
    }
    var sr = stmt.getBoundingClientRect(), sp = clamp((vh * .85 - sr.top) / (vh * .55 + sr.height * .5), 0, 1), n = wordEls.length;
    wordEls.forEach(function (w, i) { w.style.setProperty('--o', clamp((sp * (n + 6) - i) / 5, 0, 1) * .78 + .22); });
  }
  var tick = false;
  TR.on(window, 'scroll', function () { if (!tick) { tick = true; TR.raf(function () { tick = false; frame(); }); } }, { passive: true });
  TR.on(window, 'resize', frame);
  dots.forEach(function (d, i) {
    d.addEventListener('click', function () {
      var top = story.getBoundingClientRect().top + window.scrollY, total = story.offsetHeight - window.innerHeight;
      window.scrollTo({ top: top + total * ((i + .5) / 4), behavior: reduce ? 'auto' : 'smooth' });
    });
  });
  setStep(0); frame();


  /* showcase: feature strip, parallax images, count-up stats */
  var caps = ['Describe a business and get a complete multi-page website.', 'Move, resize and reorder sections visually, on any screen size.', 'Sell products with variants, stock, discounts and shipping.', 'Appointments, classes, tables and rooms, with deposits and reminders.', 'Email campaigns and automations triggered by orders, forms and bookings.'];
  var capEl = $('#featcap'), capT = null;
  $$('#feats button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('#feats button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      clearTimeout(capT); capEl.classList.add('sw'); capT = TR.to(function () { capEl.textContent = caps[+b.dataset.k]; capEl.classList.remove('sw'); }, reduce ? 0 : 240);
    });
  });
  var pars = $$('[data-par]');
  function par() {
    var vh = window.innerHeight;
    pars.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return; el.style.setProperty('--p', clamp(1 - (r.top + r.height / 2) / (vh + r.height * .0 + 1) , 0, 1).toFixed(3)); });
  }
  if (!reduce) { TR.on(window, 'scroll', par, { passive: true }); TR.on(window, 'resize', par); par(); } else { pars.forEach(function (el) { el.style.setProperty('--p', 1); }); }
  /* laurels around the stats */
  var LAUREL = '<svg viewBox="0 0 24 56"><path d="M18 54C8 44 5 30 9 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' + [8, 16, 24, 32, 40, 47].map(function (y, i) { var a = i < 5 ? 6.5 + i * .4 : 11, b = i < 5 ? 12.5 + i * .6 : 15; return '<ellipse cx="' + a + '" cy="' + y + '" rx="2.4" ry="4.4" transform="rotate(-38 ' + (6.5 + i * .4) + ' ' + y + ')" fill="currentColor" opacity="' + (.95 - i * .06) + '"/><ellipse cx="' + b + '" cy="' + (y + 2) + '" rx="2.1" ry="4" transform="rotate(32 ' + (12.5 + i * .6) + ' ' + (y + 2) + ')" fill="currentColor" opacity="' + (.75 - i * .05) + '"/>'; }).join('') + '</svg>';
  $$('#stats .lr').forEach(function (el) { el.innerHTML = LAUREL; });
  /* stats: odometer roll. Final numbers are in the DOM at rest; digits roll up from zero when scrolled into view */
  (function () {
    var bs = $$('#stats b'), box = $('#stats');
    bs.forEach(function (b) {
      var txt = (b.dataset.r || '') + b.dataset.n; b.setAttribute('aria-label', txt); b.textContent = '';
      txt.split('').forEach(function (ch) {
        var sp = document.createElement('span'); sp.setAttribute('aria-hidden', 'true');
        if (/\d/.test(ch)) {
          var d = +ch, col = document.createElement('span'), i; sp.className = 'dg'; col.className = 'col';
          for (i = 0; i < 20; i++) { var r = document.createElement('i'); r.textContent = i % 10; col.appendChild(r); }
          col.style.transform = 'translateY(' + (-(10 + d)) + 'em)'; col.dataset.to = 10 + d; sp.appendChild(col);
        } else { sp.className = "sym"; sp.textContent = ch; }
        b.appendChild(sp);
      });
    });
    if (reduce || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
    var io = TR.io(function (es) { es.forEach(function (e) {
      if (!e.isIntersecting) return; io.unobserve(e.target); box.classList.add('on');
      var rise = e.target.animate([{ opacity: .25, transform: 'translateY(.18em)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)' });
      $$('.col', e.target).forEach(function (c, i) {
        c.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(' + (-c.dataset.to) + 'em)' }], { duration: 1500 + i * 220, delay: i * 110, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
      });
    }); }, { threshold: .6 });
    bs.forEach(function (b, i) { TR.to(function () { io.observe(b); }, 0); });
  })();

  /* templates */
  var T = [
    ['Smoke & Salt', 'Restaurants and cafés', '#3A2A22', 'smoke-salt'], ['Grace City', 'Churches and ministries', '#3A3F5C', 'grace-city'],
    ['Lumen', 'Photography and portfolios', '#1E2124', 'lumen'], ['Loom & Thread', 'Online stores', '#4A3A36', 'loom-thread'],
    ['Iron District', 'Fitness and wellness', '#1F2A24', 'iron-district'], ['Karoo House', 'Hotels and accommodation', '#3F4A3A', 'karoo-house']
  ];
  function mk(c) { return '<div class="mk"><b></b><div class="hero-b" style="--tc:' + c + '"><i></i><i></i><i></i></div></div>'; }
  $('#rail').innerHTML = T.map(function (t, i) { return '<button class="card rv" style="--d:' + (i * .06) + 's" data-i="' + i + '"><div class="thumb" data-slot="tpl" data-tpl="' + t[3] + '" style="--tc:' + t[2] + '"></div><h3>' + t[0] + '</h3><span>' + t[1] + '</span></button>'; }).join('');
  $$('#rail .rv').forEach(function (el) { if ('IntersectionObserver' in window) io.observe(el); else el.classList.add('in'); });
  var rail = $('#rail');
  $('#prev').addEventListener('click', function () { rail.scrollBy({ left: -360, behavior: 'smooth' }); });
  $('#next').addEventListener('click', function () { rail.scrollBy({ left: 360, behavior: 'smooth' }); });
  var APP = '';
  var modal = $('#modal'), lastFocus;
  function closeM() { modal.classList.remove('open'); document.documentElement.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
  rail.addEventListener('click', function (e) {
    var c = e.target.closest('.card'); if (!c) return; var t = T[+c.dataset.i]; lastFocus = c;
    $('#mThumb').dataset.tpl = t[3]; modal.dispatchEvent(new CustomEvent('mn:tpl', { bubbles: true, detail: t[3] })); $('#mName').textContent = t[0]; $('#mSub').textContent = t[1];
    $('#mUse').setAttribute('href', APP + '/new/' + t[3]); $('#mUse').dataset.go = '/new/' + t[3]; $('#mView').setAttribute('href', APP + '/templates/' + t[3]); $('#mView').dataset.go = '/templates/' + t[3];
    modal.classList.add('open'); document.documentElement.style.overflow = 'hidden'; $('#mClose').focus();
  });
  $('#mClose').addEventListener('click', closeM);
  modal.addEventListener('click', function (e) { if (e.target === modal || e.target.closest('a')) closeM(); });
  TR.on(document, 'keydown', function (e) {
    if (!modal.classList.contains('open')) return;
    if (e.key === 'Escape') return closeM();
    if (e.key === 'Tab') { var f = $$('button, a', modal), i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
  });

  /* pricing */
  var P = [
    ['Free', 0, ['1 website', 'yoursite.ewdmarketing.co.za with HTTPS', '10 AI credits a month', '500 MB storage', 'Forms, CRM and bookings'], false, 'Start free'],
    ['Starter', 179, ['Up to 10 websites, 1 premium', 'Custom domain on your premium site', '100 AI credits a month', '2 GB storage', 'Remove EWD branding', '2 collaborators'], false, 'Choose Starter'],
    ['Pro', 349, ['Up to 15 websites, 1 premium', 'Custom domain on your premium site', '200 AI credits a month', '25 GB storage', 'AI chat, store and email campaigns', '5 collaborators'], true, 'Choose Pro'],
    ['Business', 749, ['Up to 25 websites, 2 premium', 'Custom domains on your premium sites', '400 AI credits a month', '100 GB storage', 'Unlimited online store', 'Unlimited collaborators, priority support'], false, 'Choose Business']
  ];
  var term = 'month', MONTHS = { month: 1, year: 12, '2year': 24, '3year': 36 }, CHARGED = { month: 1, year: 10, '2year': 19.2, '3year': 28.8 }, SAVE = { year: '2 months free', '2year': 'Save 20%', '3year': 'Save 20%' }, LEN = { year: 'year', '2year': '2 years', '3year': '3 years' }, fmt = function (n) { return 'R' + n.toLocaleString('en-ZA').replace(/[ ,]/g, ' '); };
  function plans() {
    $('#plans').innerHTML = P.map(function (p) {
      var total = Math.round(p[1] * CHARGED[term]), mo = Math.round(total / MONTHS[term]);
      var bill = p[1] === 0 ? 'Free forever' : term === 'month' ? 'Billed monthly' : fmt(total) + ' billed every ' + LEN[term] + ' · ' + SAVE[term];
      return '<div class="plan' + (p[3] ? ' hi' : '') + '"><h3>' + p[0] + '</h3><div class="amt">' + fmt(mo) + '<small>/ month</small></div><div class="bill">' + bill + '</div><ul>' + p[2].map(function (f) { return '<li>' + f + '</li>'; }).join('') + '</ul><a class="pill ' + (p[3] ? 'main' : 'line') + '" href="/signup" data-go="/signup">' + p[4] + '</a></div>';
    }).join('');
  }
  function knob() {
    var b = $$('#toggle button').filter(function (x) { return x.getAttribute('aria-pressed') === 'true'; })[0], k = $('#knob');
    k.style.width = b.offsetWidth + 'px'; k.style.transform = 'translateX(' + (b.offsetLeft - 4) + 'px)';
  }
  $$('#toggle button').forEach(function (b) { b.addEventListener('click', function () { term = b.dataset.i; $$('#toggle button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); knob(); plans(); }); });
  plans(); knob(); TR.on(window, 'resize', knob); if (document.fonts && document.fonts.ready) document.fonts.ready.then(knob);

}
