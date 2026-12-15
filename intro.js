/* ==========================================================================
   jmburdett · opening intro (3 Dec 2026; shorter, home only since 14 Dec)
   A teal pen writes JMBURDETT on a cream cover, the cover lifts off the page
   and the word flies up into its place in the bar, while the photo wall starts
   turning underneath (wall.js waits for .intro-on to go). The name takes about
   1.5 seconds, the lift 0.7. Once per visit (sessionStorage), never with reduced motion, and any click, key,
   scroll or touch skips it. The head script in layout.html arms it by adding
   .intro-on before first paint; without that class this file does nothing.
   ========================================================================== */
(function () {
  'use strict';
  var d = document, h = d.documentElement;
  var root = d.getElementById('intro');
  if (!root || !h.classList.contains('intro-on')) { if (root) root.remove(); return; }

  var KEY = 'jmb-intro';
  var VB = { x: -40, y: -40, w: 6322, h: 830 };   // must match the SVG viewBox
  var CAP = 730;                                    // Sora cap height, font units
  var LETTER = 140, START = 100, HOLD = 140;        // ms
  var WIPE = 700, FLY = 650, EXPO = 'cubic-bezier(.87,0,.13,1)';

  var svg = root.querySelector('.intro__word');
  var pen = root.querySelector('.intro__pen');
  var panel = root.querySelector('.intro__panel');
  var brand = d.querySelector('.bar .brand');
  var letters = Array.prototype.slice.call(svg.querySelectorAll('g'));

  clearTimeout(window.__introCap);                 // the head script's safety net: we're running
  try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
  root.classList.add('is-run');

  // place the word in the middle of the screen, in px, so the flight maths is plain
  var W = Math.min(innerWidth * 0.8, 760), k = W / VB.w, H = VB.h * k;
  var L = (innerWidth - W) / 2, T = (innerHeight - H) / 2 - H * 0.15;
  svg.style.cssText = 'left:' + L + 'px;top:' + T + 'px;width:' + W + 'px;height:' + H + 'px';

  // every letter is split into its outlines; each outline gets its share of the letter's time
  var plan = letters.map(function (g, i) {
    var paths = Array.prototype.slice.call(g.querySelectorAll('path'));
    // one solid shape per letter (so B, R and D keep their holes); the outlines are only drawn
    var fill = d.createElementNS('http://www.w3.org/2000/svg', 'path');
    fill.setAttribute('class', 'fill');
    fill.setAttribute('d', paths.map(function (p) { return p.getAttribute('d'); }).join(' '));
    g.insertBefore(fill, g.firstChild);
    var lens = paths.map(function (p) { return p.getTotalLength(); });
    var total = lens.reduce(function (a, b) { return a + b; }, 0);
    paths.forEach(function (p, j) {
      p.style.strokeWidth = (2.2 / k).toFixed(1);
      p.style.strokeDasharray = lens[j];
      p.style.strokeDashoffset = lens[j];
    });
    return { g: g, paths: paths, lens: lens, total: total, t0: START + i * LETTER };
  });
  var writeEnd = START + letters.length * LETTER;

  function penAt(path, len) {
    var pt = path.getPointAtLength(len);
    pen.style.transform = 'translate(' + (L + (pt.x - VB.x) * k) + 'px,' + (T + (pt.y - VB.y) * k) + 'px)';
  }

  var t0 = null, raf = 0, done = false, timers = [];
  function frame(now) {
    if (t0 === null) t0 = now;
    var t = now - t0;
    plan.forEach(function (l) {
      var p = (t - l.t0) / LETTER;
      if (p <= 0) return;
      p = Math.min(p, 1);
      var along = p * l.total;
      l.paths.forEach(function (path, j) {
        var mine = Math.max(0, Math.min(l.lens[j], along));
        path.style.strokeDashoffset = l.lens[j] - mine;
        if (along > 0 && along <= l.lens[j] && p < 1) penAt(path, mine);
        along -= l.lens[j];
      });
      if (p >= 0.8 && !l.filled) { l.filled = true; l.g.classList.add('is-filled'); }
    });
    if (t < writeEnd) raf = requestAnimationFrame(frame);
    else pen.classList.add('is-off');
  }
  pen.classList.add('is-on');
  raf = requestAnimationFrame(frame);

  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

  // the cover lifts; the page underneath starts its own arrival
  later(function () {
    h.classList.remove('intro-on');
    panel.style.transition = 'transform ' + WIPE + 'ms ' + EXPO;
    panel.style.transform = 'translateY(-100%)';
  }, writeEnd + HOLD);

  // the word flies into the bar, taking on the bar's colour as it goes
  later(function () {
    if (!brand || !brand.firstChild) return;
    var range = d.createRange();
    range.selectNodeContents(brand.firstChild);
    var r = range.getBoundingClientRect();
    if (!r.width) return;                      // bar brand hidden: just fade out
    // Sora's content box is 1260 units (970 up, 290 down), centred in the line;
    // the caps start 240 units below its top
    var s = parseFloat(getComputedStyle(brand).fontSize) / 1000;   // px per font unit in the bar
    var capTop = r.top + (r.height - 1260 * s) / 2 + (970 - CAP) * s;
    var ratio = s / k;
    var tx = r.left - L - ratio * -VB.x * k;
    var ty = capTop - T - ratio * -VB.y * k;
    svg.style.transition = 'transform ' + FLY + 'ms ' + EXPO + ', color 140ms linear 350ms';   // late, or it goes white on the cream
    svg.style.color = getComputedStyle(brand).color;
    svg.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + ratio + ')';
  }, writeEnd + HOLD + 60);

  later(finish, writeEnd + HOLD + 60 + FLY);

  function finish() {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    timers.forEach(clearTimeout);
    h.classList.remove('intro-on', 'intro-hold');
    root.classList.add('is-out');
    setTimeout(function () { root.remove(); }, 260);
    ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(function (ev) { removeEventListener(ev, finish); });
  }
  ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(function (ev) { addEventListener(ev, finish, { passive: true }); });
})();
