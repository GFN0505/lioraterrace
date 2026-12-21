/* Liora Terrace — booking box: date-range calendar, guest stepper, live total.
   Uses RATE, WHATSAPP and BOOKING_URL from js/main.js. */

(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var form = $('#book-form');
  if (!form) return;

  var pickIn = $('#pick-in'), pickOut = $('#pick-out');
  var cal = $('#calendar'), months = $('.cal__months', cal), hint = $('.cal__hint', cal);
  var prevBtn = $('.cal__nav[data-dir="-1"]', cal), nextBtn = $('.cal__nav[data-dir="1"]', cal);
  var guestsOut = $('#guests');
  var submit = $('#book-submit'), summary = $('#book-summary'), alt = $('#book-alt');
  var totalWrap = $('.booking__total'), totalNum = $('#book-total');
  var mbarInfo = $('.mbar p'), mbarBtn = $('.mbar .btn');

  var DAY = 86400000;
  var MAX_MONTHS_AHEAD = 12;
  var narrowMQ = window.matchMedia ? matchMedia('(max-width: 720px)') : null;

  var state = { cin: null, cout: null, guests: 1, picking: 'in', view: null, hover: null, opener: null };
  var lastTotal = 0;

  // ---- date helpers (local dates at midnight) ----
  function today() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function same(a, b) { return a && b && a.getTime() === b.getTime(); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function nights() { return state.cin && state.cout ? Math.round((state.cout - state.cin) / DAY) : 0; }
  function fmtShort(d) { return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); }
  function fmtLong(d) { return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
  function fmtMsg(d) { return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); }
  function money(n) { return '₦' + n.toLocaleString('en-NG'); }
  function monthsShown() { return narrowMQ && narrowMQ.matches ? 1 : 2; }
  var firstMonth = new Date(today().getFullYear(), today().getMonth(), 1);
  var lastMonth = new Date(firstMonth.getFullYear(), firstMonth.getMonth() + MAX_MONTHS_AHEAD, 1);

  // ---- calendar rendering ----
  function render() {
    var view = state.view;
    var html = '';
    var shown = monthsShown();
    var t = today();
    for (var m = 0; m < shown; m++) {
      var first = new Date(view.getFullYear(), view.getMonth() + m, 1);
      var title = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
      var lead = (first.getDay() + 6) % 7; // Monday-first
      var days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      html += '<div class="cal__month"><p class="cal__title">' + title + '</p>' +
        '<div class="cal__grid" role="grid" aria-label="' + title + '">' +
        '<span class="cal__dow" aria-hidden="true">Mo</span><span class="cal__dow" aria-hidden="true">Tu</span><span class="cal__dow" aria-hidden="true">We</span>' +
        '<span class="cal__dow" aria-hidden="true">Th</span><span class="cal__dow" aria-hidden="true">Fr</span><span class="cal__dow" aria-hidden="true">Sa</span><span class="cal__dow" aria-hidden="true">Su</span>';
      for (var b = 0; b < lead; b++) html += '<span aria-hidden="true"></span>';
      for (var d = 1; d <= days; d++) {
        var date = new Date(first.getFullYear(), first.getMonth(), d);
        var cls = 'cal__day';
        var past = date < t;
        var end = state.cout || (state.picking === 'out' && state.hover && state.hover > state.cin ? state.hover : null);
        if (same(date, t)) cls += ' is-today';
        if (same(date, state.cin)) cls += ' is-start';
        if (same(date, state.cout)) cls += ' is-end';
        if (state.cin && end && date > state.cin && date < end) cls += state.cout ? ' in-range' : ' in-preview';
        if (!state.cout && state.hover && same(date, state.hover) && state.picking === 'out' && state.cin && date > state.cin) cls += ' is-end-preview';
        var selected = same(date, state.cin) || same(date, state.cout);
        html += '<button type="button" class="' + cls + '" data-date="' + iso(date) + '"' +
          (past ? ' disabled' : '') + ' aria-pressed="' + selected + '" aria-label="' + fmtLong(date) +
          (same(date, state.cin) ? ', check-in' : '') + (same(date, state.cout) ? ', check-out' : '') + '"' +
          ' tabindex="-1">' + d + '</button>';
      }
      html += '</div></div>';
    }
    months.innerHTML = html;
    prevBtn.disabled = view <= firstMonth;
    nextBtn.disabled = new Date(view.getFullYear(), view.getMonth() + shown - 1, 1) >= lastMonth;
    hint.textContent = state.picking === 'in' ? 'Select your check-in date' : 'Now select your check-out date';
    // one focusable day (roving tabindex)
    var focusTarget = months.querySelector('.cal__day.is-start:not([disabled])') ||
      months.querySelector('.cal__day.is-today:not([disabled])') || months.querySelector('.cal__day:not([disabled])');
    if (focusTarget) focusTarget.tabIndex = 0;
  }

  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }

  function openCal(which, opener) {
    state.picking = which === 'out' && state.cin ? 'out' : 'in';
    state.opener = opener;
    var anchor = (state.picking === 'out' ? state.cout || state.cin : state.cin) || today();
    state.view = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    if (state.view < firstMonth) state.view = firstMonth;
    render();
    cal.hidden = false;
    cal.classList.remove('is-open'); void cal.offsetWidth; cal.classList.add('is-open');
    pickIn.setAttribute('aria-expanded', 'true');
    pickOut.setAttribute('aria-expanded', 'true');
    markActiveField();
    var f = months.querySelector('.cal__day[tabindex="0"]');
    if (f) f.focus({ preventScroll: true });
    if (cal.getBoundingClientRect().bottom > innerHeight) cal.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function closeCal(returnFocus) {
    if (cal.hidden) return;
    cal.hidden = true;
    pickIn.setAttribute('aria-expanded', 'false');
    pickOut.setAttribute('aria-expanded', 'false');
    pickIn.classList.remove('is-active'); pickOut.classList.remove('is-active');
    if (returnFocus && state.opener) state.opener.focus();
  }
  function markActiveField() {
    pickIn.classList.toggle('is-active', state.picking === 'in');
    pickOut.classList.toggle('is-active', state.picking === 'out');
  }

  function choose(date) {
    if (state.picking === 'in' || !state.cin || date <= state.cin) {
      state.cin = date; state.cout = null; state.picking = 'out';
      render(); markActiveField();
      var f = months.querySelector('[data-date="' + iso(date) + '"]');
      if (f) { f.tabIndex = 0; f.focus({ preventScroll: true }); }
    } else {
      state.cout = date;
      render();
      setTimeout(function () { closeCal(false); submit.focus({ preventScroll: true }); }, 280);
    }
    update();
  }

  months.addEventListener('click', function (e) {
    var b = e.target.closest('.cal__day');
    if (b && !b.disabled) choose(parse(b.getAttribute('data-date')));
  });
  months.addEventListener('mouseover', function (e) {
    var b = e.target.closest('.cal__day');
    if (!b || state.picking !== 'out' || !state.cin) return;
    var d = parse(b.getAttribute('data-date'));
    if (same(d, state.hover)) return;
    state.hover = d;
    // update preview classes without re-rendering (keeps focus stable)
    months.querySelectorAll('.cal__day').forEach(function (n) {
      var nd = parse(n.getAttribute('data-date'));
      n.classList.toggle('in-preview', d > state.cin && nd > state.cin && nd < d);
      n.classList.toggle('is-end-preview', d > state.cin && same(nd, d));
    });
  });
  months.addEventListener('mouseleave', function () {
    state.hover = null;
    months.querySelectorAll('.in-preview, .is-end-preview').forEach(function (n) { n.classList.remove('in-preview', 'is-end-preview'); });
  });

  // Keyboard: arrows move by day/week, PageUp/PageDown by month, Escape closes
  months.addEventListener('keydown', function (e) {
    var b = e.target.closest('.cal__day');
    if (!b) return;
    var d = parse(b.getAttribute('data-date'));
    var step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    var next = null;
    if (step) next = addDays(d, step);
    else if (e.key === 'PageUp') next = new Date(d.getFullYear(), d.getMonth() - 1, d.getDate());
    else if (e.key === 'PageDown') next = new Date(d.getFullYear(), d.getMonth() + 1, d.getDate());
    else if (e.key === 'Home') next = addDays(d, -((d.getDay() + 6) % 7));
    else if (e.key === 'End') next = addDays(d, 6 - ((d.getDay() + 6) % 7));
    if (!next) return;
    e.preventDefault();
    if (next < today()) next = today();
    var last = new Date(state.view.getFullYear(), state.view.getMonth() + monthsShown(), 0);
    if (next < state.view || next > last) {
      state.view = new Date(next.getFullYear(), next.getMonth() - (next > last ? monthsShown() - 1 : 0), 1);
      if (state.view < firstMonth) state.view = firstMonth;
      render();
    }
    var t = months.querySelector('[data-date="' + iso(next) + '"]');
    if (t && !t.disabled) {
      months.querySelectorAll('.cal__day').forEach(function (n) { n.tabIndex = -1; });
      t.tabIndex = 0; t.focus();
    }
  });
  cal.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); closeCal(true); } });

  prevBtn.addEventListener('click', function () {
    state.view = new Date(state.view.getFullYear(), state.view.getMonth() - 1, 1); render();
  });
  nextBtn.addEventListener('click', function () {
    state.view = new Date(state.view.getFullYear(), state.view.getMonth() + 1, 1); render();
  });
  $('.cal__clear', cal).addEventListener('click', function () {
    state.cin = state.cout = null; state.picking = 'in'; render(); markActiveField(); update();
  });
  $('.cal__done', cal).addEventListener('click', function () { closeCal(true); });

  pickIn.addEventListener('click', function () {
    if (!cal.hidden && state.picking === 'in') closeCal(false); else openCal('in', pickIn);
  });
  pickOut.addEventListener('click', function () {
    if (!cal.hidden && state.picking === 'out') closeCal(false); else openCal('out', pickOut);
  });
  document.addEventListener('pointerdown', function (e) {
    if (!cal.hidden && !cal.contains(e.target) && e.target !== pickIn && e.target !== pickOut &&
        !pickIn.contains(e.target) && !pickOut.contains(e.target)) closeCal(false);
  });
  if (narrowMQ && narrowMQ.addEventListener) narrowMQ.addEventListener('change', function () { if (!cal.hidden) render(); });

  // ---- guests stepper ----
  form.addEventListener('click', function (e) {
    var s = e.target.closest('.stepper__btn');
    if (!s) return;
    state.guests = Math.min(20, Math.max(1, state.guests + parseInt(s.getAttribute('data-step'), 10)));
    update();
  });

  // ---- summary, total, WhatsApp link, mobile bar ----
  function update() {
    var n = nights(), valid = n > 0, g = state.guests;
    pickIn.querySelector('.field__value').textContent = state.cin ? fmtShort(state.cin) : 'Add date';
    pickOut.querySelector('.field__value').textContent = state.cout ? fmtShort(state.cout) : 'Add date';
    pickIn.classList.toggle('has-value', !!state.cin);
    pickOut.classList.toggle('has-value', !!state.cout);
    guestsOut.textContent = g;
    form.querySelector('.stepper__btn[data-step="-1"]').disabled = g <= 1;
    form.querySelector('.stepper__btn[data-step="1"]').disabled = g >= 20;

    var msg = valid
      ? "Hello Liora Terrace, I'd like to book from " + fmtMsg(state.cin) + ' to ' + fmtMsg(state.cout) +
        ' (' + n + ' night' + (n > 1 ? 's' : '') + ') for ' + g + ' guest' + (g > 1 ? 's' : '') +
        '. Estimated total: ' + money(RATE * n) + '.'
      : "Hello Liora Terrace, I'd like to check availability for " + g + ' guest' + (g > 1 ? 's' : '') + '.';
    var wa = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(msg);

    submit.href = (BOOKING_URL && valid) ? BOOKING_URL(iso(state.cin), iso(state.cout), g) : wa;
    submit.querySelector('.btn__text').textContent = BOOKING_URL ? 'Check Availability' : (valid ? 'Send request on WhatsApp' : 'Check on WhatsApp');
    alt.hidden = !BOOKING_URL;
    $('a', alt).href = wa;

    if (valid) {
      summary.textContent = n + ' night' + (n > 1 ? 's' : '') + ' · ' + fmtShort(state.cin) + ' → ' + fmtShort(state.cout) +
        ' · ' + g + ' guest' + (g > 1 ? 's' : '') + ' · ' + money(RATE) + ' × ' + n + '. We will confirm on WhatsApp.';
    } else if (state.cin) {
      summary.textContent = 'Check-in ' + fmtShort(state.cin) + '. Now pick your check-out date.';
    } else {
      summary.textContent = 'Pick your dates to see your total. We will confirm availability on WhatsApp.';
    }

    var total = valid ? RATE * n : 0;
    totalWrap.hidden = !valid;
    if (valid && total !== lastTotal) window.lioraCountTo ? window.lioraCountTo(totalNum, total, lastTotal, 700) : (totalNum.textContent = total.toLocaleString('en-NG'));
    lastTotal = total;

    // Mobile sticky bar mirrors the booking
    if (mbarInfo && mbarBtn) {
      if (valid) {
        mbarInfo.innerHTML = '<strong>' + money(total) + '</strong><br><span>' +
          state.cin.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' – ' +
          state.cout.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' · ' + n + ' night' + (n > 1 ? 's' : '') + '</span>';
        mbarBtn.textContent = 'Send request';
        mbarBtn.href = submit.href;
        mbarBtn.target = '_blank'; mbarBtn.rel = 'noopener';
      } else {
        mbarInfo.innerHTML = '<strong>' + money(RATE) + '</strong><br><span>per night</span>';
        mbarBtn.textContent = 'Book Now';
        mbarBtn.href = '#book';
        mbarBtn.removeAttribute('target');
      }
    }
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); });
  update();
})();
