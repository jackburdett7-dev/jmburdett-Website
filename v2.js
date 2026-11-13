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
    // dark glass only while the room sits behind the middle of the bar (y ≈ 41)
    bar.classList.toggle('is-dark', r.top < 41 && r.bottom > 41 && !work.classList.contains('is-light'));
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ------------------------------------------------------------ 2. the room */
  var stages = d.querySelectorAll('.stage');
  var links = {};
  each('.index a', function (a) { links[a.getAttribute('data-for')] = a; });
  function light(stage) {
    work.style.setProperty('--room', stage.getAttribute('data-bg'));
    work.style.setProperty('--room-accent', stage.getAttribute('data-accent'));
    // most rooms are dark; a light one (Mollys' cream) brings its own ink
    work.style.setProperty('--room-ink', stage.getAttribute('data-ink') || '#F6F3EE');
    work.style.setProperty('--room-soft', stage.getAttribute('data-soft') || 'rgba(246,243,238,.74)');
    work.classList.toggle('is-light', stage.hasAttribute('data-light'));
    onScroll();
    for (var k in links) links[k].classList.toggle('is-current', k === stage.id);
  }
  if (stages.length) light(stages[0]);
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

  /* ------------------------------------------------------ 6. the hero screen
     Plays GBSC → Phoenix → Mollys → Littlefield → Alexander → GBSC once, after the
     screen has settled, then stops on GBSC. A tab click takes over for good.
     Phones skip Alexander (his film page has no phone capture).            */
  var screen = d.querySelector('[data-screen]');
  if (screen) {
    var HOLD = 2200;
    var urlEl = screen.querySelector('[data-url]');
    var tabs = screen.querySelectorAll('.tab');
    var timer = null, taken = false;
    var phone = matchMedia('(max-width: 760px)').matches;
    function show(k) {
      each('[data-screen] .slide', function (sl) { sl.classList.toggle('is-on', sl.getAttribute('data-k') === k); });
      Array.prototype.forEach.call(tabs, function (t) {
        var on = t.getAttribute('data-k') === k;
        t.classList.toggle('is-on', on);
        t.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      var sl = screen.querySelector('.screen__browser .slide[data-k="' + k + '"]');
      if (urlEl && sl) urlEl.textContent = sl.getAttribute('data-url');
    }
    Array.prototype.forEach.call(tabs, function (t) {
      t.addEventListener('click', function () {
        taken = true; clearTimeout(timer); screen.classList.remove('is-playing');
        show(t.getAttribute('data-k'));
      });
    });
    var order = phone ? ['gbsc', 'phoenix', 'mollys', 'littlefield', 'gbsc'] : ['gbsc', 'phoenix', 'mollys', 'littlefield', 'alexander', 'gbsc'];
    screen.style.setProperty('--hold', HOLD + 'ms');
    if (!REDUCE) {
      var step = 0;
      var next = function () {
        if (taken) return;
        step++;
        if (step >= order.length) { screen.classList.remove('is-playing'); return; }
        show(order[step]);
        // restart the lit tab's timer bar
        screen.classList.remove('is-playing'); void screen.offsetWidth;
        if (step < order.length - 1) { screen.classList.add('is-playing'); timer = setTimeout(next, HOLD); }
      };
      setTimeout(function () {
        if (taken) return;
        screen.classList.add('is-playing');
        timer = setTimeout(next, HOLD);
      }, 1700); // after the screen has settled
    }
  }

  /* --------------------------------------------------------------- wire it */
  // The whole project header arrives together, as soon as it is on screen.
  arrive('.stage', 0, null, '0px 0px -12% 0px');
  // Each slider sweeps, and each phone scrolls, when it is itself half in view.
  arrive('[data-ba]', 0.5, function (ba, still) { if (!still && ba.offsetParent !== null) setTimeout(ba._sweep, 400); });
  arrive('[data-scroll]', 0.5, function (f, still) { if (!still && f.offsetParent !== null) autoscroll(f); });
  arrive('[data-in]', 0.25);
})();
