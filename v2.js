/* ==========================================================================
   jmburdett · v2 behaviour. Everything here plays once, or answers the
   visitor's own hand. Nothing loops, nothing follows the pointer.
     1. the bar      glass once the page moves; dark glass over the work room
     2. the room     turns to the colour of the client in the middle of the screen
     3. arrivals     names rise, frames land, steps lift, once each
     4. before/after drag, tap or arrow keys; sweeps once to show it moves
     5. phones       each scrolls itself once, then it's yours to scroll
   ========================================================================== */
(function () {
  'use strict';
  var d = document;
  var REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HAS_IO = 'IntersectionObserver' in window;
  var each = function (sel, fn) { Array.prototype.forEach.call(d.querySelectorAll(sel), fn); };

  /* ------------------------------------------------------------- 1. the bar */
  var bar = d.getElementById('bar');
  var work = d.getElementById('work');
  function onScroll() {
    bar.classList.toggle('is-scrolled', scrollY > 30);
    var r = work.getBoundingClientRect();
    // dark glass while a dark room sits behind the bar (y ≈ 41); the home hero is white since 15 Dec
    bar.classList.toggle('is-dark', r.bottom > 41 && r.top < 41 && !work.classList.contains('is-light'));
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ------------------------------------------------------------ 2. the room */
  // the room opens in the hero's teal (.work__head carries it), then each
  // client's colour fades in as their project reaches the middle of the screen
  var stages = d.querySelectorAll('.work__head, .stage');
  var links = {}, current = null;
  each('.index a', function (a) { links[a.getAttribute('data-for')] = a; });
  function light(stage) {
    work.style.setProperty('--room', stage.getAttribute('data-bg'));
    work.style.setProperty('--room-accent', stage.getAttribute('data-accent'));
    // most rooms are dark; a light one (Mollys' cream) brings its own ink
    work.style.setProperty('--room-ink', stage.getAttribute('data-ink') || '#F6F3EE');
    work.style.setProperty('--room-soft', stage.getAttribute('data-soft') || 'rgba(246,243,238,.74)');
    work.classList.toggle('is-light', stage.hasAttribute('data-light'));
    // no accent pool while the room is still the hero's teal, so there's no seam
    work.style.setProperty('--pool', stage === stages[0] ? '0%' : '16%');
    current = stage;
    onScroll();
    for (var k in links) links[k].classList.toggle('is-current', k === stage.id);
  }
  if (stages.length) light(stages[0]);
  // back near the top, the room returns to the hero's teal
  addEventListener('scroll', function () {
    if (current !== stages[0] && work.getBoundingClientRect().top > innerHeight * 0.5) light(stages[0]);
  }, { passive: true });
  if (HAS_IO) {
    // a thin band across the middle of the screen decides whose room it is
    var roomIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) light(e.target); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    Array.prototype.forEach.call(stages, function (s) { roomIO.observe(s); });
  }

  /* ------------------------------------------------------------- 3. arrivals */
  function arrive(sel, threshold, onIn, margin) {
    var els = d.querySelectorAll(sel);
    if (REDUCE || !HAS_IO) { Array.prototype.forEach.call(els, function (el) { el.classList.add('is-in'); if (onIn) onIn(el, true); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
        if (onIn) onIn(e.target, false);
      });
    }, { threshold: threshold, rootMargin: margin || '0px' });
    Array.prototype.forEach.call(els, function (el) { io.observe(el); });
  }

  /* -------------------------------------------------------- 4. before/after */
  function tween(from, to, ms, step, done) {
    var t0 = performance.now();
    var raf;
    (function tick(now) {
      var p = Math.min(1, (now - t0) / ms);
      var e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; // ease in-out cubic
      step(from + (to - from) * e);
      if (p < 1) raf = requestAnimationFrame(tick); else if (done) done();
    })(t0);
    return function () { cancelAnimationFrame(raf); };
  }

  each('[data-ba]', function (ba) {
    var range = ba.querySelector('.ba__range');
    var stop = null;
    function set(v) {
      v = Math.max(0, Math.min(100, v));
      ba.style.setProperty('--pos', v + '%');
      range.value = Math.round(v);
    }
    function fromX(x) { var r = ba.getBoundingClientRect(); set((x - r.left) / r.width * 100); }
    ba.addEventListener('pointerdown', function (e) {
      if (stop) { stop(); stop = null; }
      ba.setPointerCapture(e.pointerId);
      fromX(e.clientX);
      ba.dataset.drag = '1';
    });
    ba.addEventListener('pointermove', function (e) { if (ba.dataset.drag) fromX(e.clientX); });
    ['pointerup', 'pointercancel'].forEach(function (t) { ba.addEventListener(t, function () { delete ba.dataset.drag; }); });
    range.addEventListener('input', function () { if (stop) { stop(); stop = null; } set(+range.value); });
    // On a phone half a screen of each site reads as neither, so rest mostly
    // on the new one there and leave a strip of the old.
    var rest = ba.classList.contains('ba--phone') ? 28 : 50;
    ba._sweep = function () {
      // once: open most of the way to the old site, then settle
      set(rest);
      stop = tween(rest, 82, 900, set, function () {
        stop = tween(82, rest, 1100, set, function () { stop = null; });
      });
    };
    set(rest);
  });

  /* ---------------------------------------------------------------- 5. phones */
  function autoscroll(frame) {
    var screen = frame.querySelector('.phone__screen');
    if (!screen) return;
    var cancelled = false, stop = null;
    function cancel() { cancelled = true; if (stop) stop(); }
    ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (t) { screen.addEventListener(t, cancel, { passive: true }); });
    setTimeout(function () {
      if (cancelled) return;
      var to = (screen.scrollHeight - screen.clientHeight) * 0.55;
      stop = tween(0, to, 6500, function (v) { screen.scrollTop = v; });
    }, 900);
  }

  /* --------------------------------------------------------------- wire it */
  // The whole project header arrives together, as soon as it is on screen.
  arrive('.stage', 0, null, '0px 0px -12% 0px');
  // Each slider sweeps, and each phone scrolls, when it is itself half in view.
  arrive('[data-ba]', 0.5, function (ba, still) { if (!still && ba.offsetParent !== null) setTimeout(ba._sweep, 400); });
  arrive('[data-scroll]', 0.5, function (f, still) { if (!still && f.offsetParent !== null) autoscroll(f); });
  arrive('[data-in]', 0.25);

  /* ---------------------------------------------------------- 6. portfolio */
  // Hover or focus a row and the frame shows a site from that industry. When the section first
  // arrives it steps through each industry once, then rests on the first. Never loops.
  Array.prototype.forEach.call(d.querySelectorAll('[data-pf]'), function (pf) {
    var rows = pf.querySelectorAll('.pf__row'), shots = pf.querySelectorAll('.pf__shot');
    var touched = false, timer;
    function show(key) {
      Array.prototype.forEach.call(rows, function (r) { r.classList.toggle('is-on', r.getAttribute('data-shot') === key); });
      Array.prototype.forEach.call(shots, function (s) { s.classList.toggle('is-on', s.getAttribute('data-shot') === key); });
    }
    function take(e) { touched = true; clearTimeout(timer); show(e.currentTarget.getAttribute('data-shot')); }
    Array.prototype.forEach.call(rows, function (r) { r.addEventListener('mouseenter', take); r.addEventListener('focus', take); });
    if (REDUCE || !HAS_IO || !window.matchMedia('(min-width: 861px)').matches) return;
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      var i = 0;
      (function step() {
        timer = setTimeout(function () {
          if (touched) return;
          i += 1;
          show(rows[i % rows.length].getAttribute('data-shot'));
          if (i < rows.length) step();
        }, 1600);
      })();
    }, { threshold: 0.6 });
    io.observe(pf);
  });
})();
