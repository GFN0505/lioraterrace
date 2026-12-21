/* Liora Terrace — ad tracking (Meta Pixel + Google tag), only after the visitor agrees.
   Uses META_PIXEL_ID, GOOGLE_TAG_ID and GOOGLE_ADS_LEAD from js/main.js.

   Events sent:
   - Booking request on WhatsApp with dates picked → Meta "Lead" + Google "generate_lead"
     (with the estimated total as value) + the Google Ads conversion in GOOGLE_ADS_LEAD.
   - Any other WhatsApp or phone tap → Meta "Contact" + Google "contact".
   - Video tour started → Meta "ViewContent" + Google "view_tour". */
(function () {
  'use strict';
  var META = window.META_PIXEL_ID, GTAG = window.GOOGLE_TAG_ID, LEAD = window.GOOGLE_ADS_LEAD;
  if (!META && !GTAG) return;

  var KEY = 'liora-consent';
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function store(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function load(src) { var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); }

  // Both tags load only after the visitor agrees; nothing is sent before that.
  function startGoogle() {
    if (!GTAG || window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', GTAG);
    load('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GTAG));
  }

  function startMeta() {
    if (!META || window.fbq) return;
    var f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
    window._fbq = f; f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
    load('https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', META);
    fbq('track', 'PageView');
  }

  var agreed = false;
  function grant() {
    agreed = true;
    startGoogle();
    startMeta();
  }

  function track(meta, google, params) {
    if (!agreed) return;
    if (window.gtag) gtag('event', google, params || {});
    if (window.fbq) fbq('track', meta, params || {});
  }

  // ---- Consent notice ----
  var choice = stored();
  if (choice === 'yes') grant();
  else if (choice !== 'no') showNotice();

  function showNotice() {
    var box = document.createElement('div');
    box.className = 'consent';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Cookie choice');
    box.innerHTML = '<p>We use cookies from Meta and Google to see which of our ads bring guests. ' +
      '<a href="privacy.html">Privacy</a></p>' +
      '<div class="consent__btns"><button type="button" class="consent__no">No thanks</button>' +
      '<button type="button" class="consent__yes">OK</button></div>';
    document.body.appendChild(box);
    void box.offsetWidth;   // start the slide-in from the hidden state
    box.classList.add('is-in');
    function close(v) {
      store(v);
      if (v === 'yes') grant();
      box.classList.remove('is-in');
      setTimeout(function () { box.remove(); }, 400);
    }
    box.querySelector('.consent__yes').addEventListener('click', function () { close('yes'); });
    box.querySelector('.consent__no').addEventListener('click', function () { close('no'); });
  }

  // ---- Events ----
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (href.indexOf('https://wa.me/') === 0) {
      var text = '';
      try { text = new URL(href).searchParams.get('text') || ''; } catch (err) {}
      var m = /book from .*?Estimated total: ₦([\d,]+)/.exec(text);
      if (m) {
        var value = Number(m[1].replace(/,/g, ''));
        var p = { value: value, currency: 'NGN' };
        track('Lead', 'generate_lead', p);
        if (agreed && window.gtag && LEAD) gtag('event', 'conversion', { send_to: LEAD, value: value, currency: 'NGN' });
      } else {
        track('Contact', 'contact', { method: 'whatsapp' });
      }
    } else if (href.indexOf('tel:') === 0) {
      track('Contact', 'contact', { method: 'phone' });
    }
  }, true);

  var video = document.querySelector('.tour__video');
  if (video) video.addEventListener('playing', function once() {
    video.removeEventListener('playing', once);
    track('ViewContent', 'view_tour', { content_name: 'Video tour' });
  });
})();
