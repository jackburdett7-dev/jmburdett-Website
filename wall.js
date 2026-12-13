/* Photo wall hero (13 Dec 2026, home only). Client sites stand in a turning ring, peel off and lay flat
   as a tilted wall. Plays once by itself (about 2.9s), then stays still. Each tile's path
   is worked out up front and handed to the browser, so nothing is calculated while it plays. */
(function () {
  'use strict';
  var wall = document.getElementById('wall');
  if (!wall) return;
  var tiles = Array.prototype.slice.call(wall.querySelectorAll('.tile'));
  var REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COLS = 5, ROWS = 5, N = tiles.length, RAD = Math.PI / 180;
  var T = 2900, FRAMES = innerWidth <= 860 ? 44 : 66, GATHER = 480, PEEL = 1150;
  var running = [], lastW = 0;

  // quaternions [x, y, z, w]
  function axis(x, y, z, deg) { var h = deg * RAD / 2, s = Math.sin(h); return [x * s, y * s, z * s, Math.cos(h)]; }
  function mul(a, b) {
    return [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
            a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
  }
  function rot(q, v) { var r = mul(mul(q, [v[0], v[1], v[2], 0]), [-q[0], -q[1], -q[2], q[3]]); return [r[0], r[1], r[2]]; }
  function slerp(a, b, t) {
    var d = a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3], s = d < 0 ? -1 : 1; d = Math.min(1, Math.abs(d));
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
    var w = phone ? Math.max(138, bw * .37) : Math.max(bw * .345, bh * .29), h = w * .75, gap = w * .075;
    var tilt = mul(axis(1, 0, 0, phone ? 34 : 36), axis(0, 0, 1, phone ? -13 : -15));   // the wall
    var lean = axis(1, 0, 0, -16);                                                       // the ring, seen a little from above
    // the ring stands in front of the wall, so tiles don't cut through each other on the way
    var near = .74, ringS = (phone ? .66 : .74) * near, R = Math.min(bw * .46 * near - w * ringS / 2, w * .95 * near), front = w * 1.35;
    var order = tiles.map(function (_, i) { return i; }).sort(function (a, b) {           // back row lays down first
      return (Math.floor(a / COLS) * 1.0 + (a % COLS) * .35) - (Math.floor(b / COLS) * 1.0 + (b % COLS) * .35);
    });
    var turn = []; order.forEach(function (i, k) { turn[i] = k; });
    var lag = (T - GATHER - PEEL) / (N - 1);
    var lift = phone ? h * .08 : 0;
    return tiles.map(function (el, i) {
      el.style.width = w + 'px'; el.style.height = h + 'px';
      el.style.marginLeft = -w / 2 + 'px'; el.style.marginTop = -h / 2 + 'px';
      var r = Math.floor(i / COLS), c = i % COLS;
      var flat = [(c - (COLS - 1) / 2) * (w + gap), (r - (ROWS - 1) / 2) * (h + gap), 0];
      var end = rot(tilt, flat); end[1] += lift;
      function at(ms) {
        var a = turn[i] / N * 360 + 210 * (1 - Math.pow(1 - ms / T, 1.6));
        var qr = mul(lean, axis(0, 1, 0, a));
        var pr = rot(qr, [R, 0, 0]); pr[1] += lift; pr[2] += front;
        var p = inOut(clamp((ms - GATHER - turn[i] * lag) / PEEL)), up = Math.sin(Math.PI * p);
        return { transform: matrix([pr[0] + (end[0]-pr[0])*p, pr[1] + (end[1]-pr[1])*p - up * h * .25, pr[2] + (end[2]-pr[2])*p + up * w * .5],
                            slerp(qr, tilt, p), ringS * (1 - p) + p) };
      }
      return { el: el, at: at, end: matrix(end, tilt, 1) };
    });
  }
  function rest(list) { list.forEach(function (o) { o.el.style.transform = o.end; }); }
  function stop() { running.forEach(function (a) { a.cancel(); }); running = []; }

  function play() {
    stop(); lastW = innerWidth;
    var list = plan(); rest(list); wall.classList.add('is-ready');
    if (REDUCE || !tiles[0].animate) return;
    running = list.map(function (o) {
      var k = []; for (var f = 0; f <= FRAMES; f++) k.push(o.at(T * f / FRAMES));
      return o.el.animate(k, { duration: T, easing: 'linear', fill: 'backwards' });
    });
  }
  // phones change height as the address bar hides: only a real width change counts
  addEventListener('resize', function () { if (wall.classList.contains('is-ready') && innerWidth !== lastW) { stop(); rest(plan()); lastW = innerWidth; } });

  // wait for the pictures (1.5s at most), then play
  var pics = Promise.all(tiles.map(function (t) { var im = t.firstElementChild; return im.decode ? im.decode().catch(function () {}) : 0; }));
  var cap = new Promise(function (r) { setTimeout(r, 1500); });
  Promise.race([pics, cap]).then(play);
})();
