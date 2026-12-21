/* Liora Terrace — video tour player.
   The video file has no audio track, and the player is forced muted with no sound
   controls. Plays when scrolled into view, pauses when scrolled away. Room chapters
   jump to a point in the video. */

(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var section = $('#tour');
  if (!section) return;

  var video = $('.tour__video', section);
  var device = $('.tour__device', section);
  var playBtn = $('.tour__play', section);
  var timeEl = $('.tour__time', section);
  var progress = $('.tour__progress', section);
  var fill = $('.tour__progress i', section);
  var ticks = $('.tour__ticks', section);
  var chapters = $$('.chapter', section);
  var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var loaded = false, inView = false, userPaused = false;

  // Always silent
  video.muted = true;
  video.defaultMuted = true;
  video.volume = 0;
  video.addEventListener('volumechange', function () { if (!video.muted || video.volume) { video.muted = true; video.volume = 0; } });

  var starts = chapters.map(function (c) { return parseFloat(c.getAttribute('data-t')); });
  function mmss(t) { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); }

  function load() {
    if (loaded) return;
    loaded = true;
    video.src = video.getAttribute('data-src');
    video.load();
  }

  function play() {
    load();
    var p = video.play();
    if (p && p.catch) p.catch(function () { section.classList.add('is-paused'); });
  }
  function pause() { video.pause(); }

  function setState() {
    section.classList.toggle('is-paused', video.paused);
    playBtn.setAttribute('aria-label', video.paused ? 'Play tour' : 'Pause tour');
    playBtn.setAttribute('aria-pressed', String(!video.paused));
  }
  video.addEventListener('play', setState);
  video.addEventListener('pause', setState);

  function drawTicks() {
    if (!video.duration || ticks.childElementCount) return;
    starts.forEach(function (t, i) {
      if (i === 0) return;
      var m = document.createElement('span');
      m.style.left = (t / video.duration * 100) + '%';
      ticks.appendChild(m);
    });
  }
  video.addEventListener('loadedmetadata', function () {
    drawTicks();
    timeEl.textContent = '0:00 / ' + mmss(video.duration);
  });

  // Progress, timecode and the active room
  function tick() {
    var d = video.duration || 0, t = video.currentTime || 0;
    if (d) {
      fill.style.transform = 'scaleX(' + (t / d).toFixed(4) + ')';
      timeEl.textContent = mmss(t) + ' / ' + mmss(d);
    }
    var active = 0;
    starts.forEach(function (s, i) { if (t >= s) active = i; });
    chapters.forEach(function (c, i) {
      var on = i === active;
      c.classList.toggle('is-active', on);
      if (on) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current');
      var end = i + 1 < starts.length ? starts[i + 1] : d;
      var k = on && end > starts[i] ? (t - starts[i]) / (end - starts[i]) : (i < active ? 1 : 0);
      c.style.setProperty('--p', Math.min(1, Math.max(0, k)).toFixed(3));
    });
    if (!video.paused) requestAnimationFrame(tick);
  }
  video.addEventListener('play', function () { requestAnimationFrame(tick); });
  video.addEventListener('seeked', tick);
  video.addEventListener('timeupdate', function () { if (video.paused) tick(); });

  // Controls
  function toggle() {
    if (video.paused) { userPaused = false; play(); } else { userPaused = true; pause(); }
  }
  playBtn.addEventListener('click', toggle);
  video.addEventListener('click', toggle);

  function seek(t) {
    load();
    var go = function () { video.currentTime = t; tick(); if (!userPaused) play(); };
    if (video.readyState >= 1) go(); else video.addEventListener('loadedmetadata', go, { once: true });
  }
  chapters.forEach(function (c, i) {
    c.addEventListener('click', function () { userPaused = false; seek(starts[i] + 0.05); });
  });

  // Click or drag on the progress bar to scrub
  var scrubbing = false;
  function scrubTo(e) {
    var r = progress.getBoundingClientRect();
    var k = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    if (video.duration) { video.currentTime = k * video.duration; tick(); }
  }
  progress.addEventListener('pointerdown', function (e) {
    load();
    scrubbing = true;
    progress.setPointerCapture(e.pointerId);
    scrubTo(e);
  });
  progress.addEventListener('pointermove', function (e) { if (scrubbing) scrubTo(e); });
  progress.addEventListener('pointerup', function () { scrubbing = false; });
  progress.addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowRight' ? 2 : e.key === 'ArrowLeft' ? -2 : 0;
    if (!d || !video.duration) return;
    e.preventDefault();
    video.currentTime = Math.min(video.duration, Math.max(0, video.currentTime + d));
    tick();
  });

  // Load when near, play when in view (unless reduced motion or the visitor paused it)
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) load();
    }, { rootMargin: '600px 0px' }).observe(section);
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (inView && !reduced && !userPaused) play();
      else if (!inView) pause();
    }, { threshold: 0.45 }).observe(device);
  } else {
    load();
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); else if (inView && !reduced && !userPaused) play(); });

  // Tilt the device a touch with the pointer
  if (window.matchMedia && matchMedia('(pointer: fine)').matches && !reduced) {
    section.addEventListener('pointermove', function (e) {
      var r = device.getBoundingClientRect();
      var x = (e.clientX - (r.left + r.width / 2)) / innerWidth;
      var y = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      device.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg');
      device.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg');
    });
    section.addEventListener('pointerleave', function () {
      device.style.setProperty('--ry', '0deg');
      device.style.setProperty('--rx', '0deg');
    });
  }

  setState();
})();
