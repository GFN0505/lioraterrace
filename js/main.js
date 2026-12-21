/* Liora Terrace — site behaviour */

// ===== Editable site settings =====================================

var RATE = 55000;                 // nightly rate in Naira
var WHATSAPP = '2347025150660';   // WhatsApp number for wa.me links, no plus sign

// Booking: while BOOKING_URL is null, the booking form sends guests to
// WhatsApp with their dates pre-filled. When you have a booking page, set it
// to a function that returns its URL for the chosen dates, for example:
//   BOOKING_URL = function (checkIn, checkOut, guests) {
//     return 'https://your-booking-site.com/?in=' + checkIn + '&out=' + checkOut + '&guests=' + guests;
//   };
var BOOKING_URL = null;

// Hero slideshow. Add photos to /images and list them here.
//   label — short caption shown in the slide counter and rail
//   pos   — which part of the photo stays in view when it's cropped to the wide hero
//           (raise the % to move the subject up the screen)
//   mpos  — the same, for phones and narrow screens, where the sides get cropped instead
//   pan   — direction of the slow zoom-and-pan, as [x, y] offsets
var HERO_SLIDES = [
  { src: 'images/signage-wall.jpg', label: 'The terrace', pos: 'center 48%', mpos: '22% 50%', pan: ['-3%', '1.5%'],
    alt: 'Liora Terrace signage on the brick-clad front, with the suites and paved forecourt beyond' },
  { src: 'images/pergola-night.jpg', label: 'After dark', pos: 'center 55%', mpos: '50% 50%', pan: ['3%', '2%'],
    alt: 'The planted walkway beneath the pergola at night, lit by warm wall lights between the suites' },
  { src: 'images/studio-bedroom-1.jpg', label: 'Your studio', pos: 'center 62%', mpos: '62% 50%', pan: ['2%', '-2%'],
    alt: 'The studio: an upholstered bed with crisp white linen and warm cove lighting' }
];
var SLIDE_MS = 6500;

// Gallery. Add photos to /images and list them here, in display order.
var GALLERY = [
  { src: 'images/signage-day.jpg', alt: 'Liora Terrace exterior and signage under a clear blue sky' },
  { src: 'images/studio-bedroom-1.jpg', alt: 'Studio bedroom with upholstered bed, white linen and warm cove lighting' },
  { src: 'images/pergola-day.jpg', alt: 'Sunlit pergola walkway between the studios, lined with planters' },
  { src: 'images/studio-kitchenette.jpg', alt: 'Kitchenette with white cabinets, sink and round dining table' },
  { src: 'images/reception-night.jpg', alt: 'Reception entrance glowing with warm light at night' },
  { src: 'images/studio-bedroom-2.jpg', alt: 'Studio bedroom with grey drapes and polished stone floor' },
  { src: 'images/reception-day.jpg', alt: 'Reception building with tiled roof and potted palms by day' },
  { src: 'images/walkway-plants-night.jpg', alt: 'Slatted plant wall and lit walkway in the evening' },
  { src: 'images/plant-wall-day.jpg', alt: 'Entrance garden with hanging plants on a slatted screen' },
  { src: 'images/sign-night.jpg', alt: 'Illuminated Liora Terrace sign at night' },
  { src: 'images/courtyard.jpg', alt: 'Bright paved courtyard in front of the reception' },
  { src: 'images/suite-door.jpg', alt: 'Suite entrance with brick pillars, wall lights and a timber door' },
  { src: 'images/walkway-night.jpg', alt: 'Long walkway lit by warm spotlights at night' },
  { src: 'images/signage-wall.jpg', alt: 'Brick-clad signage wall and paved forecourt' },
  { src: 'images/pergola-night.jpg', alt: 'Planted walkway beneath the pergola after dark' },
  { src: 'images/courtyard-carport.jpg', alt: 'Paved forecourt between the suites and the covered carport' },
  { src: 'images/parking.jpg', alt: 'Covered parking area beside the reception' }
];

// ==================================================================

(function () {
  'use strict';

  var reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, attrs) {
    var n = document.createElement(tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function waLink(message) { return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(message); }

  // ---- Mobile menu ----
  var burger = $('.burger');
  var mobileNav = $('#mobile-nav');
  function setMenu(open) {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mobileNav.hidden = !open;
  }
  burger.addEventListener('click', function () { setMenu(mobileNav.hidden); });
  mobileNav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });

  // ---- Hero slideshow ----
  // Each slide wipes in from the right behind a glowing light sweep while the
  // previous one recedes. The rail's progress bar drives the timing: when the
  // active bar finishes filling, the next slide plays. Pausing the bar (tab
  // hidden, hero off screen, pointer on the rail) pauses the slideshow too.
  var heroEl = $('#top');
  var track = $('.hero__track');
  var rail = $('.hero__rail');
  var sweep = $('.hero__sweep');
  var readNum = $('.hero__readout-num');
  var readLabel = $('.hero__readout-label');
  var total = HERO_SLIDES.length;
  var slides = [], railItems = [], current = 0, prevTimer = null;
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function isReduced() { return !!(reduceMotion && reduceMotion.matches); }

  heroEl.style.setProperty('--slide-ms', SLIDE_MS + 'ms');
  $('.hero__readout-total').textContent = two(total);

  HERO_SLIDES.forEach(function (s, i) {
    var img = el('img', {
      class: 'hero__slide', src: s.src, alt: s.alt, decoding: 'async', loading: 'eager'
    });
    if (i === 0) img.setAttribute('fetchpriority', 'high');
    img.style.setProperty('--pan-x', (s.pan || [])[0] || '2%');
    img.style.setProperty('--pan-y', (s.pan || [])[1] || '1%');
    img.setAttribute('aria-hidden', 'true');
    track.appendChild(img);
    slides.push(img);

    var item = el('button', {
      type: 'button', class: 'rail__item',
      'aria-label': 'Show hero photo ' + (i + 1) + ' of ' + total + ': ' + (s.label || s.alt),
      'aria-current': 'false'
    });
    item.innerHTML = '<span class="rail__top"><span class="rail__num">' + two(i + 1) + '</span>' +
      '<span class="rail__label">' + (s.label || '') + '</span></span><span class="rail__bar"><i></i></span>';
    item.addEventListener('click', function () { if (i !== current) show(i); });
    item.querySelector('.rail__bar i').addEventListener('animationend', function (e) {
      if (e.animationName === 'rail-fill' && i === current) show((current + 1) % total);
    });
    rail.appendChild(item);
    railItems.push(item);
  });
  rail.hidden = total < 2;

  // Crop position: wide screens crop top/bottom, phones crop the sides
  var narrow = window.matchMedia ? matchMedia('(max-width: 880px)') : null;
  function placeSlides() {
    var isNarrow = !!(narrow && narrow.matches);
    slides.forEach(function (img, i) {
      var s = HERO_SLIDES[i];
      img.style.objectPosition = (isNarrow && s.mpos) || s.pos || 'center';
    });
  }
  placeSlides();
  if (narrow && narrow.addEventListener) narrow.addEventListener('change', placeSlides);

  function restart(node, cls) {
    node.classList.remove(cls);
    void node.offsetWidth; // reflow so the animation plays again
    node.classList.add(cls);
  }

  function show(i, first) {
    var prev = current;
    current = i;
    slides.forEach(function (img, j) {
      img.classList.remove('is-prev');
      if (j !== i) { img.classList.remove('is-active'); img.setAttribute('aria-hidden', 'true'); }
    });
    if (!first && prev !== i) {
      slides[prev].classList.add('is-prev');
      clearTimeout(prevTimer);
      prevTimer = setTimeout(function () { slides[prev].classList.remove('is-prev'); }, 1300);
    }
    slides[i].removeAttribute('aria-hidden');
    restart(slides[i], 'is-active');
    if (!isReduced()) restart(sweep, 'run');

    railItems.forEach(function (r, j) { r.setAttribute('aria-current', j === i ? 'true' : 'false'); });
    restart(railItems[i], 'is-playing');

    readNum.textContent = two(i + 1);
    readLabel.textContent = HERO_SLIDES[i].label || '';
    restart(readNum.parentNode.parentNode, 'flash');
  }

  // Pause when the tab is hidden, the hero is scrolled away, or the pointer rests on the rail
  var hiddenTab = false, offScreen = false, onRail = false;
  function updatePause() { heroEl.classList.toggle('is-paused', hiddenTab || offScreen || onRail); }
  document.addEventListener('visibilitychange', function () { hiddenTab = document.hidden; updatePause(); });
  rail.addEventListener('mouseenter', function () { onRail = true; updatePause(); });
  rail.addEventListener('mouseleave', function () { onRail = false; updatePause(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) { offScreen = !entries[0].isIntersecting; updatePause(); })
      .observe(heroEl);
  }

  // Swipe between slides on touch screens
  var swipeX = null;
  heroEl.addEventListener('touchstart', function (e) {
    swipeX = (e.target.closest('a, button, input') || !e.touches[0]) ? null : e.touches[0].clientX;
  }, { passive: true });
  heroEl.addEventListener('touchend', function (e) {
    if (swipeX == null || !e.changedTouches[0]) return;
    var dx = e.changedTouches[0].clientX - swipeX;
    if (Math.abs(dx) > 50) show((current + (dx < 0 ? 1 : total - 1)) % total);
    swipeX = null;
  });

  // Arrow keys move between rail buttons
  rail.addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    var n = (current + d + total) % total;
    show(n);
    railItems[n].focus();
  });

  // Subtle depth: the photo drifts against the pointer (mouse/trackpad only)
  if (window.matchMedia && matchMedia('(pointer: fine)').matches) {
    var raf = null;
    heroEl.addEventListener('mousemove', function (e) {
      if (isReduced() || raf) return;
      raf = requestAnimationFrame(function () {
        raf = null;
        var r = heroEl.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        track.style.setProperty('--mx', (-x * 24).toFixed(1) + 'px');
        track.style.setProperty('--my', (-y * 16).toFixed(1) + 'px');
      });
    });
    heroEl.addEventListener('mouseleave', function () {
      track.style.setProperty('--mx', '0px');
      track.style.setProperty('--my', '0px');
    });
  }

  // Headline arrives word by word
  var h1 = $('.hero h1');
  if (h1 && !isReduced()) {
    h1.setAttribute('aria-label', h1.textContent);
    h1.innerHTML = h1.textContent.trim().split(/\s+/).map(function (w, i) {
      return '<span class="w" aria-hidden="true" style="--i:' + i + '">' + w + '</span>';
    }).join(' ');
  }

  heroEl.classList.toggle('is-reduced', isReduced());
  if (reduceMotion && reduceMotion.addEventListener) {
    reduceMotion.addEventListener('change', function () { heroEl.classList.toggle('is-reduced', isReduced()); });
  }
  // Start once the first photo is ready, so the opening wipe never reveals an empty frame
  var started = false;
  function start() { if (!started) { started = true; show(0, true); } }
  var firstImg = slides[0];
  if (firstImg.complete && firstImg.naturalWidth) start();
  else {
    firstImg.addEventListener('load', start);
    firstImg.addEventListener('error', start);
    setTimeout(start, 2500);
  }

  // ---- Past-hero state (mobile book bar, WhatsApp button offset) ----
  var hero = $('#top');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      var e = entries[0];
      document.body.classList.toggle('past-hero', !e.isIntersecting && e.boundingClientRect.top < 0);
    }, { threshold: 0 }).observe(hero);
  }

  // ---- Booking form ----
  var form = $('#book-form');
  var cin = $('#check-in'), cout = $('#check-out'), guestsInput = $('#guests');
  var submit = $('#book-submit'), summary = $('#book-summary'), alt = $('#book-alt');

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function nice(s) { return new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }

  function updateBooking() {
    var today = iso(new Date());
    cin.min = today;
    cout.min = cin.value ? iso(new Date(Date.parse(cin.value + 'T00:00:00') + 86400000)) : today;

    var nights = 0, valid = false, bad = false;
    if (cin.value && cout.value) {
      nights = Math.round((Date.parse(cout.value) - Date.parse(cin.value)) / 86400000);
      valid = nights > 0; bad = !valid;
    }
    var g = Math.max(1, parseInt(guestsInput.value, 10) || 1);
    var msg = valid
      ? "Hello Liora Terrace, I'd like to book from " + nice(cin.value) + ' to ' + nice(cout.value) + ' for ' + g + ' guest(s).'
      : "Hello Liora Terrace, I'd like to check availability for " + g + ' guest(s).';
    var wa = waLink(msg);

    submit.href = (BOOKING_URL && valid) ? BOOKING_URL(cin.value, cout.value, g) : wa;
    submit.textContent = BOOKING_URL ? 'Check Availability' : 'Check on WhatsApp';
    alt.hidden = !BOOKING_URL;
    $('a', alt).href = wa;

    summary.classList.toggle('is-error', bad);
    summary.textContent = bad ? 'Check-out must be after check-in.'
      : valid ? nights + ' night' + (nights > 1 ? 's' : '') + ' · ₦' + (RATE * nights).toLocaleString('en-NG') + ' estimated total. We will confirm on WhatsApp.'
      : 'Pick your dates to see your total. We will confirm availability on WhatsApp.';
  }
  [cin, cout, guestsInput].forEach(function (input) {
    input.addEventListener('change', updateBooking);
    input.addEventListener('input', updateBooking);
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  updateBooking();

  // ---- Gallery & lightbox ----
  var grid = $('.gallery__grid');
  var lightbox = $('#lightbox');
  var lbImg = $('img', lightbox), lbCount = $('.lb-count', lightbox), lbClose = $('.lb-close', lightbox);
  var lbIndex = -1, lastFocus = null, touchX = null;

  GALLERY.forEach(function (item, i) {
    var btn = el('button', {
      type: 'button', class: 'gi rvi',
      'aria-label': 'Open photo ' + (i + 1) + ' of ' + GALLERY.length + ': ' + item.alt
    });
    btn.appendChild(el('img', { src: item.src, alt: item.alt, loading: 'lazy', decoding: 'async' }));
    btn.addEventListener('click', function () { openLightbox(i); });
    grid.appendChild(btn);
  });

  function renderLightbox() {
    var item = GALLERY[lbIndex];
    lbImg.src = item.src;
    lbImg.alt = item.alt;
    lbCount.textContent = (lbIndex + 1) + ' / ' + GALLERY.length;
  }
  function openLightbox(i) {
    lastFocus = document.activeElement;
    lbIndex = i;
    renderLightbox();
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    lbClose.focus();
  }
  function closeLightbox() {
    lightbox.hidden = true;
    lbIndex = -1;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  function step(delta) {
    var n = GALLERY.length;
    lbIndex = (lbIndex + delta + n) % n;
    renderLightbox();
  }
  lbClose.addEventListener('click', closeLightbox);
  $('.lb-prev', lightbox).addEventListener('click', function () { step(-1); });
  $('.lb-next', lightbox).addEventListener('click', function () { step(1); });
  lightbox.addEventListener('click', function (e) { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', function (e) {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'Tab') {
      // keep focus inside the viewer
      var f = lightbox.querySelectorAll('button');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  lightbox.addEventListener('touchstart', function (e) { touchX = e.touches[0] ? e.touches[0].clientX : null; }, { passive: true });
  lightbox.addEventListener('touchend', function (e) {
    if (touchX == null || !e.changedTouches[0]) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
    touchX = null;
  });

  // ---- Footer year ----
  var year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
