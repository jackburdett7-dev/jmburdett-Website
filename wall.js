/* Photo wall hero (13 Dec 2026; carousel + scroll since 14 Dec; centred since 15 Dec, home only).
   The ring turns under the centred words and the wall lays out across the full width. While the page sits at the
   top, client sites turn slowly in a ring. Scrolling peels them off the ring and lays them flat as a
   tilted wall; scrolling back up reverses it and the ring turns again. Nothing is calculated
   once the wall is laid or the scroll stops part way. */
(function () {
  'use strict';
  var wall = document.getElementById('wall');
  if (!wall) return;
  var tiles = Array.prototype.slice.call(wall.querySelectorAll('.tile'));
  var root = document.documentElement, hero = wall.closest('.hero--wall'), pin = wall.parentNode;
  var COLS = 5, ROWS = 5, N = tiles.length, RAD = Math.PI / 180;
  var T = 2650, GATHER = 330, PEEL = 1150;       // the scroll is a playhead from 0 to T; the first tile leaves at GATHER
  var DONE = .9;                                 // the wall is finished at 90% of the hold, then rests a moment
  var IDLE = 18, KICK = 70;                      // degrees a second: carousel speed, and the extra it arrives with
  var list = null, lastW = 0, room = 0, shown = 0, spin = 0, since = 0, raf = 0, last = 0;

  // quaternions [x, y, z, w]
  function axis(x, y, z, deg) { var h = deg * RAD / 2, s = Math.sin(h); return [x * s, y * s, z * s, Math.cos(h)]; }
  function mul(a, b) {
    return [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
            a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
  }
  function rot(q, v) { var r = mul(mul(q, [v[0], v[1], v[2], 0]), [-q[0], -q[1], -q[2], q[3]]); return [r[0], r[1], r[2]]; }
  // s is the way round (1 or -1), chosen once per tile so it can't change its mind half way
  function slerp(a, b, t, s) {
    var d = Math.max(-1, Math.min(1, (a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]) * s));
    var o = Math.acos(d), k = Math.sin(o), m = k < 1e-4 ? 1 - t : Math.sin((1 - t) * o) / k, n = (k < 1e-4 ? t : Math.sin(t * o) / k) * s;
    return [a[0]*m+b[0]*n, a[1]*m+b[1]*n, a[2]*m+b[2]*n, a[3]*m+b[3]*n];
  }
  function matrix(p, q, s) {
    var x = q[0], y = q[1], z = q[2], w = q[3];
    return 'matrix3d(' + [
      (1-2*(y*y+z*z))*s, 2*(x*y+z*w)*s, 2*(x*z-y*w)*s, 0,
      2*(x*y-z*w)*s, (1-2*(x*x+z*z))*s, 2*(y*z+x*w)*s, 0,
      2*(x*z+y*w)*s, 2*(y*z-x*w)*s, (1-2*(x*x+y*y))*s, 0,
      p[0], p[1], p[2], 1].map(function (n) { return +n.toFixed(4); }).join(',') + ')';
  }
  var clamp = function (n) { return n < 0 ? 0 : n > 1 ? 1 : n; };
  var inOut = function (t) { return t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2; };

  function plan() {
    var bw = wall.clientWidth, bh = wall.clientHeight, phone = innerWidth <= 860;
    var centre = hero.classList.contains('hero--centre');      // laptops since 15 Dec, phones too since 16 Dec
    var w = phone ? Math.max(138, bw * .37) : centre ? Math.min(bw * .19, bh * .37) : Math.max(bw * .345, bh * .29), h = w * .75, gap = w * .075;
    // centred: the ring sits in the space under the words; the wall's middle sits a little below the screen's
    var ringY = 0, wallY = 0, ringX = 0, wallX = 0;
    if (centre) {
      var copyEnd = wall.parentNode.querySelector('.hero__copy .hero__cta').getBoundingClientRect().bottom - wall.getBoundingClientRect().top;
      wall.style.setProperty('--copy-end', copyEnd + 'px');
      var ringAt = copyEnd + (bh - copyEnd) * .37;               // where the ring's middle sits: clear of the buttons
      ringY = ringAt - bh / 2; wallY = bh * .12;
      wallX = -bw * .05;                                        // the laid wall reads a little right of centre without this
      wall.style.perspectiveOrigin = '50% ' + ringAt + 'px';
    }
    var tilt = mul(axis(1, 0, 0, phone ? 34 : 36), axis(0, 0, 1, phone ? -13 : -15));   // the wall
    var lean = axis(1, 0, 0, -16);                                                       // the ring, seen a little from above
    // the ring stands in front of the wall, so tiles don't cut through each other on the way
    var near = .74, ringS = (phone ? .66 : .74) * near, R = Math.min(bw * .46 * near - w * ringS / 2, w * .95 * near), front = w * 1.35;
    if (centre) R = Math.min(R, (bh - (ringY + bh / 2)) * 1.25);
    var order = tiles.map(function (_, i) { return i; }).sort(function (a, b) {           // back row lays down first
      return (Math.floor(a / COLS) * 1.0 + (a % COLS) * .35) - (Math.floor(b / COLS) * 1.0 + (b % COLS) * .35);
    });
    var turn = []; order.forEach(function (i, k) { turn[i] = k; });
    var lag = (T - GATHER - PEEL) / (N - 1);
    var lift = phone && !centre ? h * .08 : 0;
    // where the eye is, in the wall's own space: which way a tile faces is worked out here, not left to
    // backface-visibility, because Safari draws the card back over the picture (29 Dec)
    var cs = getComputedStyle(wall), po = cs.perspectiveOrigin.split(' ');
    var eye = [parseFloat(po[0]) - bw / 2, parseFloat(po[1]) - bh / 2, parseFloat(cs.perspective) || 1500];
    return tiles.map(function (el, i) {
      el.style.width = w + 'px'; el.style.height = h + 'px';
      el.style.marginLeft = -w / 2 + 'px'; el.style.marginTop = -h / 2 + 'px';
      var r = Math.floor(i / COLS), c = i % COLS;
      var flat = [(c - (COLS - 1) / 2) * (w + gap), (r - (ROWS - 1) / 2) * (h + gap), 0];
      var end = rot(tilt, flat); end[1] += lift + wallY; end[0] += wallX;
      var leave = GATHER + turn[i] * lag;
      function angle(ms) { return turn[i] / N * 360 + spin + 200 * ms / T; }
      function at(ms) {
        var qr = mul(lean, axis(0, 1, 0, angle(ms)));
        var pr = rot(qr, [R, 0, 0]); pr[1] += lift + ringY; pr[0] += ringX; pr[2] += front;
        var p = inOut(clamp((ms - leave) / PEEL)), up = Math.sin(Math.PI * p), way = 1;
        if (p) {
          var half = mul(lean, axis(0, 1, 0, angle(leave + PEEL / 2)));
          way = half[0]*tilt[0] + half[1]*tilt[1] + half[2]*tilt[2] + half[3]*tilt[3] < 0 ? -1 : 1;
        }
        var pos = [pr[0] + (end[0]-pr[0])*p, pr[1] + (end[1]-pr[1])*p - up * h * .25, pr[2] + (end[2]-pr[2])*p + up * w * .5];
        var q = slerp(qr, tilt, p, way), x = q[0], y = q[1], z = q[2], qw = q[3];
        // the tile's face points along its own z: towards the eye shows the picture, away shows the back
        back = 2*(x*z+y*qw) * (eye[0]-pos[0]) + 2*(y*z-x*qw) * (eye[1]-pos[1]) + (1-2*(x*x+y*y)) * (eye[2]-pos[2]) < 0;
        return matrix(pos, q, ringS * (1 - p) + p);
      }
      var back = false, o = { el: el, at: function (ms) { var m = at(ms); o.back = back; return m; }, back: false, shown: null };
      return o;
    });
  }
  function draw() {
    list.forEach(function (o) {
      o.el.style.transform = o.at(T * shown);
      if (o.back !== o.shown) { o.shown = o.back; o.el.classList.toggle('is-back', o.back); }
    });
    // centred: the wall under the words dims as it lays out, so the ring can turn at full brightness
    if (hero.classList.contains('hero--centre')) wall.style.setProperty('--dim', (1 - .87 * clamp((shown * T - GATHER) / (T * .35))).toFixed(3));
  }

  function setup() {
    lastW = innerWidth; list = plan();
    room = hero.offsetHeight - pin.offsetHeight;             // the scroll the hero holds for
    if (room < 40) { room = 0; shown = 1; } else shown = want();   // reduced motion or a very short screen: just the wall
    draw(); wall.classList.add('is-ready'); wake();
  }
  function want() { return clamp(-hero.getBoundingClientRect().top / (room * DONE)); }
  function tick(now) {
    raf = 0;
    var dt = last ? Math.min(100, now - last) : 16; last = now;
    // follow the scroll; a mouse wheel jumps in steps, so glide the last bit of each step
    var to = want(), next = shown + (to - shown) * (1 - Math.exp(-dt / 65));
    if (Math.abs(to - next) < .0008) next = to;
    var gliding = next !== to, moved = next !== shown; shown = next;
    // the carousel slows to a stop just before the first tile leaves the ring
    var free = 1 - clamp(shown * T / GATHER);
    if (free) { since += dt; spin = (spin + (IDLE + KICK * Math.exp(-since / 600)) * free * dt / 1000) % 720; }
    if (free || moved) draw();
    if (free || gliding) raf = requestAnimationFrame(tick); else last = 0;
  }
  function wake() { if (!raf && list && room && !root.classList.contains('intro-on')) raf = requestAnimationFrame(tick); }
  addEventListener('scroll', wake, { passive: true });
  // the ring holds still under the opening intro and starts turning as the cover lifts
  new MutationObserver(wake).observe(root, { attributes: true, attributeFilter: ['class'] });
  // phones change height as the address bar hides: only a real width change counts
  addEventListener('resize', function () { if (list && innerWidth !== lastW) setup(); });

  // wait for the pictures (1.5s at most)
  var pics = Promise.all(tiles.map(function (t) { var im = t.firstElementChild; return im.decode ? im.decode().catch(function () {}) : 0; }));
  var cap = new Promise(function (r) { setTimeout(r, 1500); });
  Promise.race([pics, cap]).then(setup);
})();
