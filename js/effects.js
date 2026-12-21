/* Liora Terrace — scroll effects, live Jos info, and small interactions */

(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var finePointer = !!(window.matchMedia && matchMedia('(pointer: fine)').matches);
  var hasIO = 'IntersectionObserver' in window;

  // ---- Scroll reveals: fallback for browsers without scroll-driven animations ----
  // Chrome/Edge animate .rv/.rvi in pure CSS. Safari and Firefox don't support that
  // yet, so there we add .in with an IntersectionObserver and CSS transitions take over.
  // Add ?fallback to the URL to force this path for testing.
  var forceFallback = /[?&]fallback\b/.test(location.search);
  var hasScrollTimeline = !forceFallback && !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()'));
  var revealIO = null;

  window.lioraReveal = function (node) {
    if (hasScrollTimeline) return;
    if (revealIO) revealIO.observe(node); else node.classList.add('in');
  };

  if (!hasScrollTimeline) {
    document.documentElement.classList.add('no-sdt');
    if (!reduced && hasIO) {
      revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); }
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    }
    $$('.rv, .rvi').forEach(window.lioraReveal);

    // Header progress line
    var bar = $('.scroll-progress');
    if (bar) {
      var ticking = false;
      var setBar = function () {
        ticking = false;
        var h = document.documentElement;
        var p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
        bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, p)).toFixed(4) + ')';
      };
      addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(setBar); } }, { passive: true });
      setBar();
    }
  }

  // ---- Live Jos weather and local time (hero) ----
  // Weather from Open-Meteo (free, no key). If it can't be reached, only the time shows.
  var live = $('.hero__live');
  if (live) {
    var liveTemp = $('.hero__live-temp', live), liveSky = $('.hero__live-sky', live), liveTime = $('.hero__live-time', live);
    var JOS = { lat: 9.88, lon: 8.88 };
    var timeFmt;
    try {
      timeFmt = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Africa/Lagos' });
    } catch (e) { timeFmt = null; }

    var renderTime = function () {
      if (timeFmt) liveTime.textContent = timeFmt.format(new Date()).toUpperCase();
    };
    var sky = function (code, isDay) {
      if (code === 0) return isDay ? 'Clear sky' : 'Clear night';
      if (code === 1) return isDay ? 'Mostly sunny' : 'Mostly clear';
      if (code === 2) return 'Partly cloudy';
      if (code === 3) return 'Overcast';
      if (code === 45 || code === 48) return 'Misty';
      if (code >= 51 && code <= 57) return 'Drizzle';
      if (code >= 61 && code <= 67) return 'Rain';
      if (code >= 80 && code <= 82) return 'Showers';
      if (code >= 95) return 'Thunderstorms';
      return 'Fair';
    };
    var renderWeather = function (w) {
      liveTemp.textContent = Math.round(w.t) + '°C';
      liveSky.textContent = sky(w.c, w.d);
      live.classList.add('has-weather');
    };
    var loadWeather = function () {
      try {
        var cached = JSON.parse(sessionStorage.getItem('liora-wx') || 'null');
        if (cached && Date.now() - cached.at < 15 * 60 * 1000) { renderWeather(cached); return; }
      } catch (e) { /* storage unavailable */ }
      if (!window.fetch) return;
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 6000);
      fetch('https://api.open-meteo.com/v1/forecast?latitude=' + JOS.lat + '&longitude=' + JOS.lon +
        '&current=temperature_2m,weather_code,is_day&timezone=Africa%2FLagos', ctrl ? { signal: ctrl.signal } : {})
        .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
        .then(function (data) {
          var c = data && data.current;
          if (!c || typeof c.temperature_2m !== 'number') return;
          var w = { t: c.temperature_2m, c: c.weather_code, d: c.is_day === 1, at: Date.now() };
          renderWeather(w);
          try { sessionStorage.setItem('liora-wx', JSON.stringify(w)); } catch (e) { /* ignore */ }
        })
        .catch(function () { /* offline or blocked: time only */ })
        .then(function () { clearTimeout(timer); });
    };
    renderTime();
    setInterval(renderTime, 20000);
    loadWeather();
    setInterval(loadWeather, 15 * 60 * 1000);
  }

  // ---- Count-up figures ----
  // <span data-count="55000" data-format="money">55,000</span> counts up when scrolled into view.
  var nf = window.Intl ? new Intl.NumberFormat('en-NG') : null;
  var fmt = function (n, money) { return money && nf ? nf.format(n) : String(n); };
  window.lioraCountTo = function (node, to, from, ms) {
    var money = node.hasAttribute('data-format');
    if (reduced) { node.textContent = fmt(to, money); return; }
    var start = null, dur = ms || 1400;
    from = from || 0;
    var tick = function (t) {
      if (start === null) start = t;
      var k = Math.min(1, (t - start) / dur);
      var e = 1 - Math.pow(2, -10 * k); // ease-out expo
      node.textContent = fmt(Math.round(from + (to - from) * (k === 1 ? 1 : e)), money);
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  var counters = $$('[data-count]');
  if (counters.length && hasIO && !reduced) {
    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        countIO.unobserve(e.target);
        window.lioraCountTo(e.target, parseInt(e.target.getAttribute('data-count'), 10));
      });
    }, { threshold: 0.6 });
    counters.forEach(function (n) {
      n.setAttribute('aria-label', n.textContent);
      n.textContent = '0';
      countIO.observe(n);
    });
  }

  // ---- Tilt + spotlight on cards (mouse/trackpad only) ----
  if (finePointer && !reduced) {
    $$('.tilt').forEach(function (card) {
      var raf = null, ev = null;
      var apply = function () {
        raf = null;
        var r = card.getBoundingClientRect();
        var x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
        card.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        card.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
        card.style.setProperty('--rx', ((0.5 - y) * 7).toFixed(2) + 'deg');
        card.style.setProperty('--ry', ((x - 0.5) * 9).toFixed(2) + 'deg');
      };
      card.addEventListener('pointermove', function (e) { ev = e; if (!raf) raf = requestAnimationFrame(apply); });
      card.addEventListener('pointerleave', function () {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  // ---- Reviews: slow, endless marquee (pauses on hover, focus or touch) ----
  var reviews = $('.review-track');
  if (reviews && !reduced) {
    var figs = $$('.review', reviews);
    var lane = document.createElement('div');
    lane.className = 'marquee';
    figs.forEach(function (f) { lane.appendChild(f); });
    figs.forEach(function (f) {
      var c = f.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.setAttribute('inert', '');
      lane.appendChild(c);
    });
    reviews.appendChild(lane);
    reviews.classList.add('is-marquee');
    reviews.addEventListener('touchstart', function () { reviews.classList.toggle('is-held'); }, { passive: true });
  }

  // ---- Menu highlights the section you're reading ----
  var navLinks = $$('.nav-links a[href^="#"]');
  if (navLinks.length && hasIO) {
    var byId = {};
    navLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var spyIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var link = byId[e.target.id];
        if (!link) return;
        if (e.isIntersecting) {
          navLinks.forEach(function (a) { a.classList.remove('is-active'); a.removeAttribute('aria-current'); });
          link.classList.add('is-active');
          link.setAttribute('aria-current', 'location');
        } else if (link.classList.contains('is-active')) {
          link.classList.remove('is-active');
          link.removeAttribute('aria-current');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) spyIO.observe(s); });
  }

  // ---- Installable app (offline support + "Install app" button where the browser offers it) ----
  var onLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !onLocal) {
    addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
  var installBtn = $('#install-app');
  var deferredPrompt = null;
  addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn) installBtn.hidden = false;
  });
  if (installBtn) {
    installBtn.addEventListener('click', function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () { deferredPrompt = null; installBtn.hidden = true; });
    });
  }
  addEventListener('appinstalled', function () { if (installBtn) installBtn.hidden = true; });
})();
