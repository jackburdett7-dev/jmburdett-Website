/* Liquid glass mouse (13 Dec 2026, every page), after premotio.com. A lens follows the mouse and bends the
   page under it: things swell, drag a little with the movement and split into colour at
   the edges. It grows with speed and melts away when the mouse stops, so text is always
   clear to read. Buttons, cards and the client wall lean towards the mouse as well.
   The bending needs Chrome or Edge; other browsers get the leaning only.
   Off on touch screens and with reduced motion, and asleep whenever nothing moves. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var SIZE = 240, PULL = 56, lens = null, parts = null;

  /* ---- the lens: a picture of which way each point is pushed, used as an SVG filter */
  if (/Chrome\//.test(navigator.userAgent) && CSS.supports('backdrop-filter', 'url(#a)')) {
    var n = 256, c = d.createElement('canvas'), x = c.getContext('2d'), im, i, j, u, v, r, f, g;
    c.width = c.height = n; im = x.createImageData(n, n);
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
      u = (i + .5) / n * 2 - 1; v = (j + .5) / n * 2 - 1; r = Math.hypot(u, v);
      f = r < 1 ? Math.pow(1 - r * r, 2) : 0;                      // nothing at the rim, so the lens has no visible edge
      g = f;
      var k = (j * n + i) * 4;
      im.data[k] = 127.5 - u * g * 3.1 * 127.5 * .95; im.data[k + 1] = 127.5 - v * g * 3.1 * 127.5 * .95;   // red, green: swell
      im.data[k + 2] = 255 * f; im.data[k + 3] = 255;              // blue: how much of the drag each point feels
    }
    x.putImageData(im, 0, 0);
    var box = d.createElement('div'), url = c.toDataURL();
    function filter(id) {
      return '<filter id="' + id + '" x="0" y="0" width="' + SIZE + '" height="' + SIZE + '" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">' +
        '<feImage href="' + url + '" x="0" y="0" width="' + SIZE + '" height="' + SIZE + '" preserveAspectRatio="none" result="m"/>' +
        '<feColorMatrix class="drive" in="m" type="matrix" values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 0 0 0 0 0 1" result="push"/>' +
        // red, green and blue are bent by very slightly different amounts: a thin glass edge, nothing more
        [['r', .95, '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0'], ['g', 1, '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0'], ['b', 1.05, '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0']].map(function (c) {
          return '<feDisplacementMap in="SourceGraphic" in2="push" scale="' + PULL * c[1] + '" xChannelSelector="R" yChannelSelector="G"/><feColorMatrix type="matrix" values="' + c[2] + ' 0 0 0 1 0" result="' + c[0] + '"/>';
        }).join('') + '<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/></filter>';
    }
    box.innerHTML = '<svg class="warp-defs" aria-hidden="true">' + filter('warp-a') + filter('warp-b') + '</svg><div class="warp" aria-hidden="true"></div>';
    parts = box.querySelectorAll('.drive'); lens = box.lastChild;
    d.body.appendChild(box.firstChild); d.body.appendChild(lens);
  }

  /* ---- things that lean towards the mouse */
  var live = new Set();
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target._w.forEach(function (o) { if (e.isIntersecting) live.add(o); else { live.delete(o); put(o, 0, 0, 1); } }); }); }, { rootMargin: '80px' });
  [['tile', '.wall .tile img'],
   ['pull', '.btn, .bar__nav a, .bar .brand, .visit, .index a, .pf__go, .step__n, .foot a, .byline img, .about__photo, .note__head img'],
   ['lean', '.frame, .pf__view, .pf__row, .step, .about__card, .note, .faq details']].forEach(function (k) {
    d.querySelectorAll(k[1]).forEach(function (el) {
      var o = { el: el, box: k[0] === 'tile' ? el.parentNode : el, kind: k[0], x: 0, y: 0, s: 1 };
      (o.box._w = o.box._w || []).push(o); io.observe(o.box);
    });
  });
  // translate and scale are set on their own, so they never fight the page's own transforms
  function put(o, x, y, s) {
    o.x = x; o.y = y; o.s = s;
    var still = !x && !y && s === 1;
    o.el.style.translate = still ? '' : x.toFixed(2) + 'px ' + y.toFixed(2) + 'px';
    o.el.style.scale = still ? '' : s.toFixed(4);
  }
  function react(k) {
    var moving = false, on = mouse.on, list = Array.from(live);
    var boxes = on ? list.map(function (o) { return o.box.getBoundingClientRect(); }) : null;
    list.forEach(function (o, i) {
      var tx = 0, ty = 0, ts = 1;
      if (on) {
        var b = boxes[i], own = o.box === o.el;
        var dx = mouse.x - (b.left + b.width / 2 - (own ? o.x : 0)), dy = mouse.y - (b.top + b.height / 2 - (own ? o.y : 0));
        if (o.kind === 'tile') {
          var f = Math.max(0, 1 - Math.hypot(dx, dy) / 190); f *= f; ts = 1 + .05 * f; ty = -4 * f;
        } else {
          var pad = o.kind === 'pull' ? 26 : 0;
          if (Math.abs(dx) < b.width / 2 + pad && Math.abs(dy) < b.height / 2 + pad) {
            var most = o.kind === 'pull' ? 5 : 3;
            tx = dx / (b.width / 2 + pad) * most; ty = dy / (b.height / 2 + pad) * most;
            ts = o.kind === 'pull' ? 1.03 : b.width > 700 ? 1.004 : 1.012;
          }
        }
        if (mouse.down && o.kind === 'lean') { tx = o.x; ty = o.y; ts = o.s; }     // hold still while dragging a slider
      }
      var x = o.x + (tx - o.x) * k, y = o.y + (ty - o.y) * k, s = o.s + (ts - o.s) * k;
      if (Math.abs(tx - x) < .04 && Math.abs(ty - y) < .04 && Math.abs(ts - s) < .0004) { x = tx; y = ty; s = ts; } else moving = true;
      if (x !== o.x || y !== o.y || s !== o.s) put(o, x, y, s);
    });
    return moving;
  }

  /* ---- the mouse */
  var mouse = { x: 0, y: 0, on: false, down: false }, px = 0, py = 0;
  var b = { x: 0, y: 0, vx: 0, vy: 0, s: 0 }, flip = 0, shown = false;
  function bend(dt) {
    if (!lens) return false;
    var vx = (mouse.x - px) / dt, vy = (mouse.y - py) / dt; px = mouse.x; py = mouse.y;      // px per ms
    var kv = 1 - Math.exp(-dt / 70); b.vx += (vx - b.vx) * kv; b.vy += (vy - b.vy) * kv;
    var speed = Math.hypot(b.vx, b.vy), want = mouse.on && !mouse.down ? .5 * Math.min(1, speed / 1.3) : 0;
    b.s += (want - b.s) * (1 - Math.exp(-dt / (want > b.s ? 90 : 380)));                     // quick to rise, slow to melt
    var k = 1 - Math.exp(-dt / 45); b.x += (mouse.x - b.x) * k; b.y += (mouse.y - b.y) * k;
    if (b.s < .012 && want < .012) { b.s = 0; if (shown) { shown = false; lens.style.visibility = 'hidden'; } return speed > .004; }
    var s = b.s * .6, cap = Math.max(1, speed / 1.6), gx = -b.vx / cap * .13, gy = -b.vy / cap * .13;
    flip ^= 1;                                                                               // swap between two copies so the browser redraws the change
    parts[flip].setAttribute('values', s + ' 0 ' + gx + ' 0 ' + (.5 - .5 * s) + ' 0 ' + s + ' ' + gy + ' 0 ' + (.5 - .5 * s) + ' 0 0 0 0 0 0 0 0 0 1');
    lens.style.backdropFilter = 'url(#warp-' + (flip ? 'b' : 'a') + ')';
    lens.style.transform = 'translate3d(' + b.x.toFixed(1) + 'px,' + b.y.toFixed(1) + 'px,0)';
    if (!shown) { shown = true; lens.style.visibility = 'visible'; }
    return true;
  }
  var raf = 0, last = 0;
  function tick(now) {
    var dt = Math.min(50, last ? now - last : 16) || 16; last = now;
    var a = react(1 - Math.exp(-dt / 95)), c = bend(dt);
    if (a || c) raf = requestAnimationFrame(tick); else { raf = 0; last = 0; }
  }
  function wake() { if (!raf) raf = requestAnimationFrame(tick); }
  addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    if (!mouse.on) { b.x = px = e.clientX; b.y = py = e.clientY; }
    mouse.on = true; mouse.x = e.clientX; mouse.y = e.clientY; wake();
  }, { passive: true });
  root.addEventListener('pointerleave', function () { mouse.on = false; wake(); });
  addEventListener('pointerdown', function (e) { if (e.pointerType !== 'touch') { mouse.down = true; wake(); } });
  ['pointerup', 'pointercancel'].forEach(function (t) { addEventListener(t, function () { mouse.down = false; wake(); }); });
  addEventListener('scroll', function () { if (mouse.on) wake(); }, { passive: true });
})();
