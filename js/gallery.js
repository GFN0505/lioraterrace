/* Liora Terrace — gallery: filter buttons, tiles that ease in as they load,
   full-screen viewer with thumbnail strip, swipe, pinch/double-tap zoom.
   Uses GALLERY from js/main.js. */

(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var grid = $('.gallery__grid');
  if (!grid) return;

  var FILTERS = [
    { key: 'all', label: 'All' },
    { key: 'day', label: 'By day' },
    { key: 'night', label: 'After dark' },
    { key: 'studio', label: 'The studio' }
  ];
  var current = 'all';

  function small(src) { return src.replace(/^images\//, 'images/sm/'); }

  // ---- Tiles ----
  var tiles = GALLERY.map(function (item, i) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gi rvi';
    btn.setAttribute('data-tag', item.tag || 'day');
    btn.style.viewTransitionName = 'gi-' + i;
    var img = document.createElement('img');
    img.src = small(item.src);
    img.srcset = small(item.src) + ' 480w, ' + item.src + ' 960w';
    img.sizes = '(max-width: 600px) 46vw, 280px';
    img.alt = item.alt;
    img.loading = 'lazy';
    img.decoding = 'async';
    var done = function () { btn.classList.add('is-loaded'); };
    if (img.complete && img.naturalWidth) done(); else { img.addEventListener('load', done); img.addEventListener('error', done); }
    btn.appendChild(img);
    btn.addEventListener('click', function () { openViewer(i); });
    grid.appendChild(btn);
    if (window.lioraReveal) window.lioraReveal(btn);
    return btn;
  });

  function visibleIndexes() {
    var out = [];
    GALLERY.forEach(function (item, i) { if (current === 'all' || item.tag === current) out.push(i); });
    return out;
  }
  function labelTiles() {
    var vis = visibleIndexes();
    vis.forEach(function (gi, n) {
      tiles[gi].setAttribute('aria-label', 'Open photo ' + (n + 1) + ' of ' + vis.length + ': ' + GALLERY[gi].alt);
    });
  }

  // ---- Filters ----
  var bar = $('.gallery__filters');
  var count = $('.gallery__count');
  if (bar) {
    FILTERS.forEach(function (f) {
      var n = f.key === 'all' ? GALLERY.length : GALLERY.filter(function (g) { return g.tag === f.key; }).length;
      if (!n) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.setAttribute('data-filter', f.key);
      b.setAttribute('aria-pressed', String(f.key === current));
      b.innerHTML = f.label + ' <span class="chip__n">' + n + '</span>';
      b.addEventListener('click', function () { applyFilter(f.key); });
      bar.appendChild(b);
    });
  }
  function applyFilter(key) {
    if (key === current) return;
    current = key;
    $$('.chip', bar).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-filter') === key)); });
    var swap = function () {
      tiles.forEach(function (t, i) { t.hidden = !(key === 'all' || GALLERY[i].tag === key); });
      labelTiles();
      if (count) count.textContent = visibleIndexes().length + ' photos';
    };
    if (document.startViewTransition && !reduced) document.startViewTransition(swap);
    else swap();
  }
  labelTiles();
  if (count) count.textContent = GALLERY.length + ' photos';

  // ---- Viewer ----
  var lb = $('#lightbox');
  var stage = $('.lb-stage', lb), img = $('.lb-stage img', lb);
  var lbCount = $('.lb-count', lb), lbClose = $('.lb-close', lb);
  var thumbs = $('.lb-thumbs', lb);
  var list = [], pos = 0, lastFocus = null;

  function buildThumbs() {
    thumbs.innerHTML = '';
    list.forEach(function (gi, n) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'lb-thumb';
      b.setAttribute('aria-label', 'Show photo ' + (n + 1) + ': ' + GALLERY[gi].alt);
      var t = document.createElement('img');
      t.src = small(GALLERY[gi].src); t.alt = ''; t.decoding = 'async';
      b.appendChild(t);
      b.addEventListener('click', function () { go(n - pos); });
      thumbs.appendChild(b);
    });
  }
  function render(dir) {
    var gi = list[pos];
    resetZoom(true);
    img.classList.remove('from-left', 'from-right');
    if (dir && !reduced) { void img.offsetWidth; img.classList.add(dir > 0 ? 'from-right' : 'from-left'); }
    img.src = GALLERY[gi].src;
    img.alt = GALLERY[gi].alt;
    lbCount.textContent = String(pos + 1).padStart(2, '0') + ' / ' + String(list.length).padStart(2, '0');
    $$('.lb-thumb', thumbs).forEach(function (b, n) {
      if (n === pos) {
        b.setAttribute('aria-current', 'true');
        b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced ? 'auto' : 'smooth' });
      } else b.removeAttribute('aria-current');
    });
    // warm up neighbours
    [1, -1].forEach(function (d) { var n = list[(pos + d + list.length) % list.length]; (new Image()).src = GALLERY[n].src; });
  }
  function openViewer(gi) {
    lastFocus = document.activeElement;
    list = visibleIndexes();
    pos = Math.max(0, list.indexOf(gi));
    buildThumbs();
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    render(0);
    lbClose.focus();
  }
  function closeViewer() {
    lb.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  function go(d) {
    if (!d) return;
    pos = (pos + d + list.length) % list.length;
    render(d);
  }
  lbClose.addEventListener('click', closeViewer);
  $('.lb-prev', lb).addEventListener('click', function () { go(-1); });
  $('.lb-next', lb).addEventListener('click', function () { go(1); });
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target === stage) closeViewer(); });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeViewer();
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'Tab') {
      var f = $$('button', lb).filter(function (b) { return b.offsetParent !== null; });
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // ---- Zoom: pinch (touch / trackpad), double-tap or double-click, drag to pan; swipe to change photo ----
  var z = { s: 1, x: 0, y: 0 };
  var pointers = new Map(), pinch = null, drag = null, lastTap = 0;
  function applyZoom(animate) {
    img.style.transition = animate ? 'transform .35s cubic-bezier(.2,.7,.2,1)' : 'none';
    img.style.transform = 'translate3d(' + z.x + 'px,' + z.y + 'px,0) scale(' + z.s + ')';
    lb.classList.toggle('is-zoomed', z.s > 1.01);
  }
  function clampPan() {
    var w = img.offsetWidth, h = img.offsetHeight;
    var mx = Math.max(0, (w * z.s - w) / 2), my = Math.max(0, (h * z.s - h) / 2);
    z.x = Math.min(mx, Math.max(-mx, z.x));
    z.y = Math.min(my, Math.max(-my, z.y));
  }
  function resetZoom(instant) { z = { s: 1, x: 0, y: 0 }; applyZoom(!instant); }
  function zoomAt(cx, cy, s) {
    var r = img.getBoundingClientRect();
    var ox = cx - (r.left + r.width / 2), oy = cy - (r.top + r.height / 2);
    var k = s / z.s;
    z.x = (z.x - ox) * k + ox; z.y = (z.y - oy) * k + oy; z.s = s;
    clampPan();
  }
  function dist() { var p = Array.from(pointers.values()); return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); }
  function mid() { var p = Array.from(pointers.values()); return { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 }; }

  img.addEventListener('pointerdown', function (e) {
    img.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) { pinch = { d: dist(), s: z.s }; drag = null; }
    else if (pointers.size === 1) { drag = { x: e.clientX, y: e.clientY, ox: z.x, oy: z.y }; }
  });
  img.addEventListener('pointermove', function (e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size === 2) {
      var m = mid();
      zoomAt(m.x, m.y, Math.min(4, Math.max(1, pinch.s * dist() / pinch.d)));
      applyZoom(false);
    } else if (drag && z.s > 1.01) {
      z.x = drag.ox + (e.clientX - drag.x); z.y = drag.oy + (e.clientY - drag.y);
      clampPan(); applyZoom(false);
    } else if (drag) {
      img.style.transition = 'none';
      img.style.transform = 'translate3d(' + (e.clientX - drag.x) * 0.6 + 'px,0,0)';
    }
  });
  function endPointer(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (pointers.size === 0 && drag) {
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (z.s <= 1.01) {
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
        else if (Math.abs(dx) < 6 && Math.abs(dy) < 6) {
          var now = Date.now();
          if (now - lastTap < 300) { zoomAt(e.clientX, e.clientY, 2.5); applyZoom(true); lastTap = 0; }
          else { lastTap = now; resetZoom(); }
        } else resetZoom();
      } else if (Math.abs(dx) < 6 && Math.abs(dy) < 6) {
        var t = Date.now();
        if (t - lastTap < 300) { resetZoom(); lastTap = 0; } else lastTap = t;
      }
      drag = null;
    }
    if (z.s < 1.02 && !pointers.size) resetZoom();
  }
  img.addEventListener('pointerup', endPointer);
  img.addEventListener('pointercancel', endPointer);
  // Trackpad pinch / ctrl+wheel
  img.addEventListener('wheel', function (e) {
    if (!e.ctrlKey) return;
    e.preventDefault();
    zoomAt(e.clientX, e.clientY, Math.min(4, Math.max(1, z.s * Math.exp(-e.deltaY * 0.01))));
    applyZoom(false);
  }, { passive: false });
})();
