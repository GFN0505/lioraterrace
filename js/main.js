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
// Planned slides from the design (photos not yet added):
//   images/hero-signage-day.webp   — Liora Terrace signage on the brick-clad front, clear blue sky
//   images/hero-sign-night.webp    — The illuminated sign at night, lit reception beyond
//   images/hero-walkway-night.webp — Lantern-lit walkway at night, stone path lined with palms (pos 'center 60%')
var HERO_SLIDES = [
  { src: 'images/studio-bed.webp', alt: 'The studio: an upholstered bed with crisp white linen and warm cove lighting', pos: 'center 55%' }
];
var SLIDE_MS = 6000;

// Gallery. Add photos to /images and list them here, in display order.
// Planned photos from the design (not yet added):
//   images/gallery-exterior.webp          — Liora Terrace exterior and signage under a clear blue sky
//   images/gallery-pergola.webp           — Sunlit pergola walkway between the studios, lined with planters
//   images/gallery-reception-night.webp   — Reception entrance glowing with warm light at night
//   images/gallery-reception-day.webp     — Reception building with tiled roof and potted palms by day
//   images/gallery-plant-wall.webp        — Slatted plant wall and lit walkway in the evening
//   images/gallery-entrance-garden.webp   — Entrance garden with hanging plants on a slatted screen
//   images/gallery-sign-night.webp        — Illuminated Liora Terrace sign at night
//   images/gallery-courtyard.webp         — Bright paved courtyard in front of the reception
//   images/gallery-walkway-night.webp     — Long walkway lit by warm spotlights at night
//   images/gallery-signage-wall.webp      — Brick-clad signage wall and paved forecourt
//   images/gallery-pergola-night.webp     — Planted walkway beneath the pergola after dark
//   images/gallery-parking.webp           — Covered parking area beside the reception
var GALLERY = [
  { src: 'images/studio-bed.webp', alt: 'Studio bedroom with upholstered bed, white linen and warm cove lighting' },
  { src: 'images/studio-kitchenette.webp', alt: 'Kitchenette with white cabinets, sink and round dining table' },
  { src: 'images/studio-bedroom-drapes.webp', alt: 'Studio bedroom with grey drapes and polished stone floor' }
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
  var media = $('.hero__media');
  var dotsWrap = $('.hero__dots');
  var slides = [], dots = [], current = 0, timer = null;

  HERO_SLIDES.forEach(function (s, i) {
    var img = el('img', {
      class: 'hero__slide' + (i === 0 ? ' is-active' : ''),
      src: s.src, alt: s.alt, decoding: 'async',
      loading: i === 0 ? 'eager' : 'lazy'
    });
    img.style.objectPosition = s.pos || 'center';
    if (i !== 0) img.setAttribute('aria-hidden', 'true');
    media.appendChild(img);
    slides.push(img);

    var dot = el('button', {
      type: 'button', class: 'hero__dot',
      'aria-label': 'Show hero photo ' + (i + 1) + ' of ' + HERO_SLIDES.length,
      'aria-current': i === 0 ? 'true' : 'false'
    });
    dot.appendChild(document.createElement('span'));
    dot.addEventListener('click', function () { show(i); startSlides(); });
    dotsWrap.appendChild(dot);
    dots.push(dot);
  });
  dotsWrap.hidden = HERO_SLIDES.length < 2;

  function show(i) {
    current = i;
    slides.forEach(function (img, j) {
      img.classList.toggle('is-active', j === i);
      if (j === i) img.removeAttribute('aria-hidden'); else img.setAttribute('aria-hidden', 'true');
    });
    dots.forEach(function (d, j) { d.setAttribute('aria-current', j === i ? 'true' : 'false'); });
  }
  function stopSlides() { if (timer) { clearInterval(timer); timer = null; } }
  function startSlides() {
    stopSlides();
    if (HERO_SLIDES.length < 2 || (reduceMotion && reduceMotion.matches)) return;
    timer = setInterval(function () { show((current + 1) % HERO_SLIDES.length); }, SLIDE_MS);
  }
  if (reduceMotion && reduceMotion.addEventListener) reduceMotion.addEventListener('change', startSlides);
  startSlides();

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
