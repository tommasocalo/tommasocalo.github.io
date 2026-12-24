---
layout: script
---
/* The wall: what is behind the page.
 *
 * A wall of pencil wireframes is pinned across the window and drifts a little
 * as the page scrolls. Now and then one of them resolves: its wobbly pencil
 * boxes ease into crisp components (a bar, inputs with a caret, a chart,
 * toggles, buttons), each part arriving in reading order, stays a while and
 * relaxes back into a sketch. That happens in the margins alone: behind the
 * column of text, whether the words stand on the bare wall or on a pane of
 * glass, a mockup is always a sketch and keeps still. There the wall is also
 * fainter, except under the glass, whose own veil protects the words on it.
 * Under a pointer a pane is also a lens: what is behind it moves as if the
 * glass were liquid (FLOWMAP, further down).
 *
 * What it costs. The pencil's wobble is seeded, not animated, so the wall at
 * rest is a still picture. A picture is drawn only when something in it has
 * changed. The mockups go on resolving for as long as there is somebody
 * there: LIFE seconds after the last sign of the visitor (a move of the
 * pointer, a scroll, a key) no more of them start, those under way finish,
 * and nothing runs until the next sign.
 */
(function () {
  var canvas = document.getElementById('bg');
  if (!canvas) return;
  /* Without a fine pointer nothing follows the hand, but the wall still
     works on its own (see armAuto). On a touch screen it does so at a slower
     pace: fewer mockups resolving at once, longer pauses between them. */
  var TOUCH_ONLY = window.matchMedia('not ((any-hover: hover) and (any-pointer: fine))').matches;

  var ctx = canvas.getContext('2d');
  if (!ctx.roundRect) {                       /* tiny fallback for old engines */
    ctx.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
  }

  var W = 0, H = 0, DPR = 1;
  var frames = [];
  var ptr = { x: -1e4, y: -1e4, on: false };
  var rafId = 0, restTimer = 0, lastMove = 0, blinking = false, lastT = 0;
  /* The wall is a vertically tiling pattern (period P) drawn at a parallax
     fraction of the page scroll — pinned-to-glass read as a sticker, and the
     mockups you resolved scrolled away for good. Wrapping brings them back. */
  var SCROLL_FAC = 0.35, P = 0, STRIDE = 0;
  /* The mockups that are resolving now, and the timer that starts the next. */
  var autos = [], autoTimer = 0;
  var LIFE = 20, sign = performance.now();
  var INK = [25, 28, 32], ACC = [53, 126, 221];

  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mqSlow = window.matchMedia('(update: slow), (update: none)');
  function reduced() { return mqReduce.matches || mqSlow.matches; }
  function hidden() { return getComputedStyle(canvas).display === 'none'; }

  /* Deterministic noise: pencil strokes must not shimmer between frames. */
  function h1(n) { var s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); }
  function h2(n) { return h1(n) * 2 - 1; }
  function mul32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function readTokens() {
    var cs = getComputedStyle(document.documentElement);
    var i = cs.getPropertyValue('--art-ink-rgb').trim().split(/[\s,]+/).map(Number);
    var a = cs.getPropertyValue('--art-accent-rgb').trim().split(/[\s,]+/).map(Number);
    if (i.length === 3 && !i.some(isNaN)) INK = i;
    if (a.length === 3 && !a.some(isNaN)) ACC = a;
    frames.forEach(function (f) { f.still = null; });
  }
  function ink(al) { return 'rgba(' + INK[0] + ',' + INK[1] + ',' + INK[2] + ',' + al + ')'; }
  function acc(al) { return 'rgba(' + ACC[0] + ',' + ACC[1] + ',' + ACC[2] + ',' + al + ')'; }

  /* ---- the mockup templates: each is a small screen with real parts --- */
  var TEMPLATES = [
    function (w, h, parts) {                                     /* feed */
      parts.push({ k: 'bar', x: .06, y: .05, w: .88, h: .055, d: 0 });
      parts.push({ k: 'img', x: .06, y: .14, w: .88, h: .26, d: .10 });
      parts.push({ k: 'text', x: .06, y: .45, w: .88, h: .10, n: 3, d: .22 });
      parts.push({ k: 'card', x: .06, y: .60, w: .41, h: .20, d: .34 });
      parts.push({ k: 'card', x: .53, y: .60, w: .41, h: .20, d: .40 });
      parts.push({ k: 'btn', x: .06, y: .855, w: .34, h: .075, d: .55 });
    },
    function (w, h, parts) {                                     /* form */
      parts.push({ k: 'bar', x: .06, y: .05, w: .88, h: .055, d: 0 });
      parts.push({ k: 'text', x: .06, y: .15, w: .40, h: .035, n: 1, d: .10 });
      parts.push({ k: 'in', x: .06, y: .20, w: .88, h: .075, d: .16 });
      parts.push({ k: 'text', x: .06, y: .31, w: .34, h: .035, n: 1, d: .24 });
      parts.push({ k: 'in', x: .06, y: .36, w: .88, h: .075, d: .30 });
      parts.push({ k: 'text', x: .06, y: .47, w: .46, h: .035, n: 1, d: .38 });
      parts.push({ k: 'in', x: .06, y: .52, w: .88, h: .075, d: .44 });
      parts.push({ k: 'tog', x: .06, y: .65, w: .20, h: .055, d: .54 });
      parts.push({ k: 'btn', x: .06, y: .855, w: .40, h: .075, d: .62 });
    },
    function (w, h, parts) {                                     /* dashboard */
      parts.push({ k: 'bar', x: .06, y: .05, w: .88, h: .055, d: 0 });
      parts.push({ k: 'chart', x: .06, y: .14, w: .88, h: .32, d: .12 });
      parts.push({ k: 'card', x: .06, y: .52, w: .26, h: .16, d: .28 });
      parts.push({ k: 'card', x: .37, y: .52, w: .26, h: .16, d: .34 });
      parts.push({ k: 'card', x: .68, y: .52, w: .26, h: .16, d: .40 });
      parts.push({ k: 'text', x: .06, y: .74, w: .88, h: .10, n: 3, d: .50 });
    },
    function (w, h, parts) {                                     /* list */
      parts.push({ k: 'bar', x: .06, y: .05, w: .88, h: .055, d: 0 });
      parts.push({ k: 'in', x: .06, y: .14, w: .88, h: .065, d: .10 });
      for (var i = 0; i < 4; i++) {
        parts.push({ k: 'row', x: .06, y: .24 + i * .145, w: .88, h: .115, d: .18 + i * .09 });
      }
      parts.push({ k: 'btn', x: .60, y: .855, w: .34, h: .075, d: .60 });
    }
  ];

  /* The same window gives the same wall. Laid out again at a size that needs
     no other mockups (a tablet's toolbars coming and going change the height
     of the window), it keeps what was resolved on it. */
  function buildLayout() {
    var before = frames;
    frames = [];
    var rnd = mul32(20260731);
    var fw = W < 620 ? 200 : 268;
    var fh = Math.round(fw * 1.38);
    var gapX = W < 620 ? 40 : 96, gapY = 104;
    var cols = Math.ceil((W + gapX) / (fw + gapX)) + 1;
    var rows = Math.ceil((H + 2 * (fh + gapY)) / (fh + gapY));
    STRIDE = fh + gapY;
    P = rows * STRIDE;
    var ox = (W - (cols * (fw + gapX) - gapX)) / 2;
    var id = 0;
    for (var c = 0; c < cols; c++) {
      var stagger = (rnd() - .5) * fh * 0.55;
      for (var r = 0; r < rows; r++) {
        var x = ox + c * (fw + gapX) + (rnd() - .5) * 10;
        var y = r * STRIDE + stagger + (rnd() - .5) * 10;
        var parts = [];
        TEMPLATES[Math.floor(rnd() * TEMPLATES.length)](fw, fh, parts);
        frames.push({ x: x, y: y, w: fw, h: fh, parts: parts, r: 0, t: 0, seed: id * 97.31 });
        id++;
      }
    }
    if (before.length === frames.length && before[0].x === frames[0].x) {
      frames.forEach(function (f, i) { f.r = before[i].r; f.t = before[i].t; });
    } else autos = [];
  }

  /* ---- pencil: strokes like a hand's, their wobble seeded and still -------
     Each of these adds its lines to a path (pen): the canvas's own, or one
     that is kept (atRest, below). */
  function pLine(pen, x1, y1, x2, y2, s, jit, over) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    var o1 = over * (0.4 + h1(s) * 0.8), o2 = over * (0.4 + h1(s + 7) * 0.8);
    var sx = x1 - ux * o1, sy = y1 - uy * o1, ex = x2 + ux * o2, ey = y2 + uy * o2;
    var nx = -uy, ny = ux;
    var m1 = h2(s + 1) * jit, m2 = h2(s + 2) * jit;
    pen.moveTo(sx + nx * h2(s + 3) * jit * .4, sy + ny * h2(s + 3) * jit * .4);
    pen.bezierCurveTo(sx + dx * .33 + nx * m1, sy + dy * .33 + ny * m1,
      sx + dx * .66 + nx * m2, sy + dy * .66 + ny * m2, ex, ey);
  }
  function pRect(pen, x, y, w, h, s, jit, over, passes) {
    for (var p = 0; p < passes; p++) {
      var q = s + p * 13.7;
      pLine(pen, x, y, x + w, y, q, jit, over);
      pLine(pen, x + w, y, x + w, y + h, q + 1.1, jit, over);
      pLine(pen, x + w, y + h, x, y + h, q + 2.2, jit, over);
      pLine(pen, x, y + h, x, y, q + 3.3, jit, over);
    }
  }
  function pHatch(pen, x, y, w, h, s, jit, step) {
    for (var d = -h; d < w; d += step) {
      var x1 = x + d, y1 = y + h, x2 = x + d + h, y2 = y;
      var cx1 = Math.max(x, x1), cx2 = Math.min(x + w, x2);
      if (cx2 <= cx1) continue;
      var t1 = (cx1 - x1) / (x2 - x1), t2 = (cx2 - x1) / (x2 - x1);
      pLine(pen, cx1, y1 + (y2 - y1) * t1, cx2, y1 + (y2 - y1) * t2, s + d, jit * .6, 1.5);
    }
  }

  /* The pencil of one part of a mockup whose corner is at (x0, y0), as much
     of it as is left when the part has resolved by r: its lines, or its
     hatching if it is a picture or a chart. */
  function hatched(p) { return p.k === 'img' || p.k === 'chart'; }
  function pencil(pen, f, p, x0, y0, r, hatching) {
    var x = x0 + p.x * f.w, y = y0 + p.y * f.h, w = p.w * f.w, h = p.h * f.h;
    var s = f.seed + p.x * 31.7 + p.y * 57.3;
    var jit = (1 - r) * 2.6 + 0.15, over = (1 - r) * 5.0;
    if (hatching) { pHatch(pen, x + 2, y + 2, w - 4, h - 4, s + 3, jit, 11); return; }
    if (p.k !== 'text') { pRect(pen, x, y, w, h, s, jit, over, r < 0.5 ? 2 : 1); return; }
    var n = p.n || 3;
    for (var i = 0; i < n; i++) {
      var ly = y + (n === 1 ? h / 2 : h * (i + .5) / n);
      var lw = w * (i === n - 1 ? 0.55 : (0.82 + h1(s + i) * 0.18));
      pLine(pen, x, ly, x + lw, ly, s + i * 5.1, jit * .8, over * .5);
    }
  }

  function smoothstep(e0, e1, x) { var t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

  /* ---- one part, cross-faded from sketch (r=0) to component (r=1) ----- */
  function drawPart(f, p, r) {
    var x = f.x + p.x * f.w, y = f.sy + p.y * f.h, w = p.w * f.w, h = p.h * f.h;
    var s = f.seed + p.x * 31.7 + p.y * 57.3;

    if (r < 0.985) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = ink((1 - r) * 0.21);
      ctx.beginPath(); pencil(ctx, f, p, f.x, f.sy, r); ctx.stroke();
      if (hatched(p)) {
        ctx.strokeStyle = ink((1 - r) * 0.11);
        ctx.beginPath(); pencil(ctx, f, p, f.x, f.sy, r, true); ctx.stroke();
      }
    }

    if (r > 0.015) {
      var a = r;
      ctx.lineWidth = 1;
      ctx.strokeStyle = ink(0.24 * a);
      ctx.fillStyle = ink(0.035 * a);
      var rr = Math.min(5, h / 2);
      if (p.k === 'text') {
        var n2 = p.n || 3;
        ctx.fillStyle = ink(0.20 * a);
        for (var j = 0; j < n2; j++) {
          var ly2 = y + (n2 === 1 ? h / 2 - 1.5 : h * (j + .35) / n2);
          var lw2 = w * (j === n2 - 1 ? 0.55 : (0.82 + h1(s + j) * 0.18));
          ctx.fillRect(x, ly2, lw2 * a, 2.5);
        }
      } else if (p.k === 'btn') {
        ctx.fillStyle = acc(0.15 * a); ctx.strokeStyle = acc(0.30 * a);
        ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = acc(0.40 * a);
        ctx.fillRect(x + w * .28, y + h / 2 - 1.25, w * .44, 2.5);
      } else if (p.k === 'in') {
        ctx.beginPath(); ctx.roundRect(x, y, w, h, rr); ctx.fill(); ctx.stroke();
        ctx.fillStyle = acc(0.62 * a * (blinking ? 0.55 + 0.45 * Math.sin(f.t * 4) : 1));
        ctx.fillRect(x + 8, y + h * .25, 1.5, h * .5);      /* caret: it is live */
        ctx.fillStyle = ink(0.20 * a);
        ctx.fillRect(x + 14, y + h / 2 - 1, w * .34, 2);
      } else if (p.k === 'tog') {
        ctx.fillStyle = acc(0.16 * a); ctx.strokeStyle = acc(0.30 * a);
        ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = acc(0.45 * a);
        ctx.beginPath(); ctx.arc(x + w - h / 2, y + h / 2, h / 2 - 2.5, 0, 6.2832); ctx.fill();
      } else if (p.k === 'bar') {
        ctx.fillStyle = ink(0.055 * a); ctx.strokeStyle = ink(0.20 * a);
        ctx.beginPath(); ctx.roundRect(x, y, w, h, rr); ctx.fill(); ctx.stroke();
        ctx.fillStyle = ink(0.28 * a);
        for (var d3 = 0; d3 < 3; d3++) ctx.fillRect(x + w - 10 - d3 * 6, y + h / 2 - 1, 3.5, 2);
        ctx.fillRect(x + 8, y + h / 2 - 1.5, w * .30, 3);
      } else if (p.k === 'chart') {
        ctx.beginPath(); ctx.roundRect(x, y, w, h, rr); ctx.fill(); ctx.stroke();
        var bars = 7, bw = (w - 20) / bars;
        for (var b = 0; b < bars; b++) {
          var bh = (h - 18) * (0.25 + h1(s + b * 3.1) * 0.75) * a;
          ctx.fillStyle = acc(0.22 * a);
          ctx.fillRect(x + 10 + b * bw, y + h - 9 - bh, bw * 0.6, bh);
        }
      } else if (p.k === 'row') {
        ctx.beginPath(); ctx.roundRect(x, y, w, h, rr); ctx.fill(); ctx.stroke();
        ctx.fillStyle = ink(0.16 * a);
        ctx.beginPath(); ctx.arc(x + h / 2, y + h / 2, h * 0.28, 0, 6.2832); ctx.fill();
        ctx.fillStyle = ink(0.22 * a);
        ctx.fillRect(x + h + 2, y + h * .30, w * .42, 2.5);
        ctx.fillStyle = ink(0.13 * a);
        ctx.fillRect(x + h + 2, y + h * .58, w * .60, 2.5);
      } else {                                            /* card / img */
        ctx.beginPath(); ctx.roundRect(x, y, w, h, rr); ctx.fill(); ctx.stroke();
        if (p.k === 'img') {
          ctx.strokeStyle = ink(0.18 * a);
          ctx.beginPath();
          ctx.moveTo(x + 6, y + h - 6); ctx.lineTo(x + w * .42, y + h * .42); ctx.lineTo(x + w * .62, y + h - 6);
          ctx.moveTo(x + w * .52, y + h - 6); ctx.lineTo(x + w * .74, y + h * .55); ctx.lineTo(x + w - 6, y + h - 6);
          ctx.stroke();
          ctx.fillStyle = ink(0.16 * a);
          ctx.beginPath(); ctx.arc(x + w * .78, y + h * .26, h * 0.08, 0, 6.2832); ctx.fill();
        } else {
          ctx.fillStyle = ink(0.13 * a);
          ctx.fillRect(x + 7, y + h * .30, w * .62, 2.5);
          ctx.fillRect(x + 7, y + h * .52, w * .40, 2.5);
        }
      }
    }
  }

  /* Most mockups are at rest at any time, and at rest a mockup is always the
     same few hundred strokes: they are worked out once, kept as three paths
     (its outline, its lines, its hatching) and drawn where the mockup is, in
     the colour asked for if it is not the wall's own (place, below). */
  function atRest(f, colour) {
    if (!f.rest) {
      var outline = new Path2D(), lines = new Path2D(), hatch = new Path2D();
      pRect(outline, 0, 0, f.w, f.h, f.seed, 3.2, 7, 1);
      f.parts.forEach(function (p) {
        pencil(lines, f, p, 0, 0, 0);
        if (hatched(p)) pencil(hatch, f, p, 0, 0, 0, true);
      });
      f.rest = [[outline, 0.14], [lines, 0.21], [hatch, 0.11]];
    }
    ctx.lineWidth = 1;
    ctx.translate(f.x, f.sy);
    f.rest.forEach(function (path) {
      if (colour) { ctx.strokeStyle = colour; ctx.globalAlpha = path[1]; } else ctx.strokeStyle = ink(path[1]);
      ctx.stroke(path[0]);
    });
    ctx.translate(-f.x, -f.sy);
  }

  function drawFrame(f) {
    var r = f.r;
    if (r < 0.002) { atRest(f); return; }
    if (r < 0.985) {
      ctx.strokeStyle = ink((1 - r) * 0.14); ctx.lineWidth = 1;
      ctx.beginPath(); pRect(ctx, f.x, f.sy, f.w, f.h, f.seed, (1 - r) * 3.0 + 0.2, (1 - r) * 7, 1); ctx.stroke();
    }
    if (r > 0.015) {
      ctx.strokeStyle = ink(0.16 * r); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(f.x, f.sy, f.w, f.h, 8); ctx.stroke();
    }
    for (var i = 0; i < f.parts.length; i++) {
      var p = f.parts[i];
      drawPart(f, p, smoothstep(p.d, p.d + 0.42, r));   /* reading order */
    }
  }

  /* One wall for the whole site. Where it has drifted to and what is resolved
     on it are kept when a page is left, and the next page starts from there:
     between two pages the sketch stays as it is instead of starting over. */
  var KEEP = 'wall', wallBase = 0;
  function keepWall() {
    if (!frames.length || reduced()) return;
    var now = performance.now();
    try {
      sessionStorage.setItem(KEEP, JSON.stringify({
        w: W, h: H,
        off: Math.round((wallBase + (window.scrollY || 0) * SCROLL_FAC) % P * 100) / 100,
        r: frames.map(function (f) { return Math.round(f.r * 100) / 100; }),
        a: autos.map(function (ev) { return [ev.i, Math.round(now - ev.t0), Math.round(ev.dur)]; })
      }));
    } catch (e) {}
  }
  function recallWall() {
    var k = null;
    try { k = JSON.parse(sessionStorage.getItem(KEEP) || 'null'); } catch (e) {}
    /* The same wall only at the same size: another window has another layout. */
    if (!k || k.w !== W || k.h !== H || !k.r || k.r.length !== frames.length || reduced()) return;
    var now = performance.now();
    wallBase = k.off - (window.scrollY || 0) * SCROLL_FAC;
    for (var i = 0; i < frames.length; i++) frames[i].r = k.r[i] || 0;
    autos = (k.a || []).filter(function (a) { return a[0] < frames.length; })
      .map(function (a) { return { i: a[0], t0: now - a[1], dur: a[2] }; });
  }

  function layoutPositions() {
    var off = reduced() ? 0 : wallBase + (window.scrollY || 0) * SCROLL_FAC;
    for (var i = 0; i < frames.length; i++) {
      var f = frames[i];
      f.sy = ((f.y - off) % P + P) % P - STRIDE;
    }
  }

  /* The column of text is kept quiet. From the left edge of the page's blocks
     to the right one the wall is a sketch that keeps still, and has 30% of its
     ink where no glass is over it; from EASE px off them it has all of it, and
     a life of its own. This is painted into the picture and not laid over it
     (a mask would stand still on the screen while the lens under a pointer
     moves the wall). The years of Publications are among the blocks: on a
     wide window they stand further out than the list they belong to. */
  var BLOCKS = 'main > *, .pub-year';
  var QUIET = 0.30, EASE = 130, colL = 0, colR = 0, colInk = null, colAll = null;
  function measureColumn() {
    colL = W / 2 - 430; colR = W / 2 + 430;
    Array.prototype.forEach.call(document.querySelectorAll(BLOCKS), function (el) {
      var b = el.getBoundingClientRect();
      if (!b.width) return;
      colL = Math.min(colL, b.left - 16); colR = Math.max(colR, b.right + 16);
    });
    colInk = across([0, 0, 0], 0, 1 - QUIET);
    colAll = across([0, 0, 0], 0, 1);
  }
  /* How far into the column a point is: 0 out of it, 1 from its edge on. */
  function into(x) { return Math.max(0, Math.min(1, (x - colL) / EASE + 1, (colR - x) / EASE + 1)); }
  /* A colour that comes in with that, up to as much of it as is asked for: for
     what is drawn from a corner x0 px from the window's. */
  function across(rgb, x0, most) {
    var g = ctx.createLinearGradient(-x0, 0, W - x0, 0);
    [0, colL - EASE, colL, colR, colR + EASE, W].filter(function (x) { return x >= 0 && x <= W; }).sort(function (a, b) { return a - b; })
      .forEach(function (x) { g.addColorStop(x / W, 'rgba(' + rgb + ',' + most * into(x) + ')'); });
    return g;
  }

  /* A mockup on the wall. The part of it that is in the column is the sketch
     it is at rest, whatever the rest of it is doing. */
  function place(f) {
    var a = into(f.x), b = into(f.x + f.w);
    if (f.r < 0.002 || a + b === 2) { atRest(f); return; }
    drawFrame(f);
    if (!(a + b)) return;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = colAll;
    ctx.fillRect(f.x - 12, f.sy - 12, f.w + 24, f.h + 24);
    ctx.globalCompositeOperation = 'source-over';
    atRest(f, f.still || (f.still = across(INK, f.x, 1)));
    ctx.restore();
  }

  /* How much of a mockup is in the window and out of the column: as much of it
     as is seen to resolve. */
  function outside(f) {
    var left = Math.min(f.x + f.w, colL - EASE / 2) - Math.max(f.x, 0);
    var right = Math.min(f.x + f.w, W) - Math.max(f.x, colR + EASE / 2);
    return (Math.max(0, left) + Math.max(0, right)) / f.w;
  }

  function render() {
    if (!W) return;                     /* a phone turned wide: not laid out yet */
    var began = performance.now();
    layoutPositions();
    /* Where each pane is, and how much of it is there. For a visitor who
       asked for less motion the wall is one still picture, which the page
       scrolls over: no pane has a place on it. */
    var sig = '', gi, gr, ga, panes = reduced() ? 0 : glassEls.length;
    for (gi = 0; gi < panes; gi++) {
      gr = glassBox[gi] = glassEls[gi].getBoundingClientRect();
      glassOn[gi] = 0;
      if (!gr.width || gr.bottom < 0 || gr.top > H || gr.right < 0 || gr.left > W) continue;
      ga = glassOn[gi] = presence(glassEls[gi]);
      sig += gi + ':' + Math.round(gr.left * 2) + ',' + Math.round(gr.top * 2) + ',' + Math.round(gr.width * 2) + ',' + Math.round(ga * 100) + ' ';
    }

    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < frames.length; i++) {
      var f = frames[i];
      if (f.sy > H + 40 || f.sy + f.h < -40) continue;
      place(f);
    }
    /* The scene goes to the lens BEFORE the column is quieted, and only when
       a pane has the pointer in it: what the lens bends is the sketch at full
       strength (attenuated first, it was left with almost nothing to bend:
       alpha 0.61/255 under a card). */
    snapFresh = flowEnergy > THRESH && lensWanted() && lensSource();

    ctx.save();
    /* The column is quieted EXCEPT under the glass panes, punched out as
       even-odd holes. A pane has the sketch at full strength, which is also
       exactly what the lens samples, so a bent patch and the flat scene
       around it can never disagree in brightness; how much of it is left
       under the pane's words is seen to last (stepBack). */
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    var partial = [];
    for (gi = 0; gi < panes; gi++) {
      ga = glassOn[gi];
      if (!ga) continue;
      gr = glassBox[gi];
      var grad2 = Math.min(glassRad[gi], gr.width / 2, gr.height / 2);
      ctx.roundRect(gr.left, gr.top, gr.width, gr.height, grad2);
      if (ga < 1) partial.push([gr, grad2, ga]);
    }
    ctx.clip('evenodd');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = colInk;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    /* THE GLASS IS A LENS under the pointer: the scene behind the pane the
       pointer is in is drawn again through the field the pointer has left
       (see FLOWMAP). */
    drawGlassLenses();

    /* A pane part of the way in or out has that part of the full strength
       under it: the column's quieting is laid over the rest. */
    for (var pi = 0; pi < partial.length; pi++) {
      var pr = partial[pi][0];
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pr.left, pr.top, pr.width, pr.height, partial[pi][1]);
      ctx.clip();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1 - partial[pi][2];
      ctx.fillStyle = colInk;
      ctx.fillRect(pr.left, pr.top, pr.width, pr.height);
      ctx.restore();
    }

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    for (gi = 0; gi < panes; gi++) if (glassOn[gi]) stepBack(glassBox[gi], glassRad[gi], glassOn[gi]);
    ctx.restore();

    /* The panes are drawn where they were found. One that has moved or faded
       since the frame before is still on its way, and gets another frame. */
    glassMoved = sig !== glassSig;
    glassSig = sig;
    drawnAt = performance.now();
    cost += (drawnAt - began - cost) * 0.2;
  }

  /* Under the middle of a pane, where its words are, the sketch steps back.
     Along the rim it is whole, for the rim to bend it: from NEAR px in it
     fades, to CALM of itself FAR px in, in FADES steps, each a smaller pane
     taken out of what the one before has left. (r is the pane's box, rad the
     radius of its corners, on how much of it is there.) */
  var CALM = 0.18, NEAR = 4, FAR = 22, FADES = 9;
  function stepBack(r, rad, on) {
    var half = Math.min(r.width, r.height) / 2, near = Math.min(NEAR, half * 0.18), far = Math.min(FAR, half * 0.68);
    ctx.fillStyle = 'rgba(0,0,0,' + (1 - Math.pow(CALM, on / FADES)) + ')';
    for (var i = 0; i < FADES; i++) {
      var d = near + (far - near) * i / (FADES - 1);
      ctx.beginPath();
      ctx.roundRect(r.left + d, r.top + d, r.width - d * 2, r.height - d * 2, Math.max(4, Math.min(rad, half) - d / 2));
      ctx.fill();
    }
  }
  var GLASS_SEL = '.cover, .news--home .news-timeline__item, .footer-links, #everything-else > a, .social-link, .theme-toggle--float, .site-nav__bg';
  var glassEls = [], glassOn = [], glassBox = [], glassRad = [], glassWide = [], glassSig = '', glassMoved = false;
  var drawnAt = 0;                    /* when the wall was last drawn, ms    */
  /* How much of a pane is on screen, from 0 to 1: its own opacity and that of
     what it stands in. A pane that is not shown bends nothing (the home
     page's buttons stay at the top of the screen, hidden, once they have
     become the bar), and one that is fading has that much of the sketch
     under it (the same buttons on their way, a card coming into view). An
     entry of the news deck under the top one is not a pane here: it lies
     under that entry, with only its lower lip showing. */
  function presence(el) {
    if (el.classList.contains('is-offstage')) return 0;
    if (el.checkVisibility && !el.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true })) return 0;
    var a = 1;
    for (var n = el; n && n !== document.body && a > 0.01; n = n.parentElement) a *= parseFloat(getComputedStyle(n).opacity);
    return a > 0.01 ? Math.min(1, a) : 0;
  }
  /* With each pane, the radius its stylesheet gives its corners, and whether
     it is one that text stands on. */
  function scanGlass() {
    glassEls = Array.prototype.slice.call(document.querySelectorAll(GLASS_SEL));
    glassOn = []; glassBox = [];
    glassRad = glassEls.map(function (el) { return parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0; });
    glassWide = glassEls.map(function (el) { return el.matches('.cover, .news-timeline__item'); });
  }


  /* Whether the lens has this frame's scene (see lensSource). */
  var snapFresh = false;

  /* ======================================================================
   * FLOWMAP — the mechanism behind DeepSeek's liquid lens, ported to 2D.
   *
   * The distortion is NOT computed from where the pointer is. It is painted
   * into a coarse screen-space field that PERSISTS and decays, so the medium
   * remembers where the hand has been. That memory is the whole difference
   * between "a shape following the cursor" and a wake in liquid.
   *
   *   R  = influence   how disturbed this patch of the field is
   *   VX,VY = the direction the hand was travelling when it passed
   *
   * Every frame the field is scaled by DECAY (0.925 at 30fps ≈ a half-life of
   * a third of a second) and the brush stamps a gaussian at the smoothed
   * pointer. Written with max(), not +=, so repeated passes never blow out —
   * a high-water mark that then evaporates.
   * ====================================================================== */
  var FLOW_CELL = 24;                 /* px per field cell                   */
  var FLOW_DECAY = 0.966;             /* ~0.67s half-life: a slow, thick wake */
  var FLOW_RADIUS = 84;               /* brush radius, px                     */
  var FLOW_PRESENCE = 0.42;           /* just being there                    */
  var FLOW_VELBONUS = 0.7;            /* moving fast paints more             */
  /* Drag and swirl are PX AT FULL INFLUENCE, never geometric transforms.
     Swirl was an angle applied about the stir point, so displacement grew
     with distance from it: a pixel 200px away, at only 0.4 rad, moved 87px.
     Move fast, influence rises, the far field explodes — the breakage at
     speed. As bounded offsets along unit directions, the worst case is the
     sum of these three, whatever the pointer does. */
  var DISTORT = 8;                    /* px dragged along the remembered flow */
  var SWIRL_PX = 0;                   /* px of tangential shear (the vortex)  */
  /* The lens is a SCALE with a profile, not a pull in px. A displacement
     proportional to influence peaks where influence peaks and collapses just
     outside it — that jump is what tears a line as it crosses. Here the core
     magnifies almost uniformly (a uniform scale does not deform a line at
     all, it only enlarges it) and eases to nothing at the rim, so the mapping
     stays monotone: the line stretches and springs back, it can never break.
     Radius is its own constant, independent of the brush. */
  var LENS_R = 220;                   /* px: how wide the dome is             */
  var LENS_MAG = 0.16;                /* peak magnification, 0.16 = +16%      */
  var THRESH = 0.012;                 /* influence too weak to be seen        */
  var fw = 0, fh = 0, fInf = null, fVx = null, fVy = null, fTmp = null, fWas = null, flowEnergy = 0;
  /* The lens belongs to the pane the cursor is IN. The field itself is
     global — it is painted wherever the pointer travels, and it has to be,
     because that memory of the gesture is what makes the wake — but a pane
     may only SPEND it while the pointer is actually over that pane. Without
     this, passing near a card warped its interior from the outside: the
     glass reacting to something that never touched it. Engagement rises in
     ~100ms and falls in ~230ms, so leaving a card RELEASES the warp rather
     than cutting it, and the field's own decay finishes the gesture. */
  var engage = new WeakMap();
  var ENGAGE_IN = 0.34, ENGAGE_OUT = 0.10;
  /* Spreading is a random walk: width grows as sqrt(number of passes). So
     HOW FAST it widens and HOW FAR it finally reaches are two different
     knobs, and they pull opposite ways. Few passes per frame over a
     long-lived field spreads slowly but ends up wider than many passes over
     a short-lived one — 1 pass across ~45 frames reaches further than 3
     across ~11, and you can watch it happen instead of it arriving already
     wide. None of this touches the pointer tracking, which stays tight, so
     the onset under the cursor is as immediate as it ever was: what got
     slower is the spreading, not the response. */
  var DIFFUSE = 1;                    /* relaxation passes per frame          */

  /* Two-stage damping, DeepSeek's trick: velocity is read from the GAP
     between the raw pointer and its own smoothed follower, so inertia comes
     for free and no frame-delta timing is needed. */
  var mSm = { x: -1, y: -1, vx: 0, vy: 0 };

  function flowResize() {
    fw = Math.ceil(W / FLOW_CELL) + 1;
    fh = Math.ceil(H / FLOW_CELL) + 1;
    fInf = new Float32Array(fw * fh);
    fVx = new Float32Array(fw * fh);
    fVy = new Float32Array(fw * fh);
    fTmp = new Float32Array(fw * fh);
    fWas = new Float32Array(fw * fh);
    flowEnergy = 0;
    mSm.x = -1;
  }

  /* One step of the field. Says whether it is still changing: under a pointer
     that rests it comes to rest too, and without one it dies away. */
  function flowStep() {
    if (!fInf || (!ptr.on && !flowEnergy)) return false;
    var was = flowEnergy, most = 0;
    if (mSm.x < 0 && ptr.on) { mSm.x = ptr.x; mSm.y = ptr.y; }
    if (ptr.on) {
      /* Tighter than DeepSeek's 0.10: their field fills the whole viewport,
         so a trailing brush reads as inertia. Ours is a small disturbance
         inside a card, where the same lag just reads as the effect being
         late. The brush now sits almost under the cursor.
         Velocity is still read from the gap between raw and smoothed
         pointer — but that gap is ~3x smaller now, so the factor is scaled
         up to keep the same sense of speed. */
      mSm.x += (ptr.x - mSm.x) * 0.60;
      mSm.y += (ptr.y - mSm.y) * 0.60;
      mSm.vx += ((ptr.x - mSm.x) * 3.2 - mSm.vx) * 0.40;
      mSm.vy += ((ptr.y - mSm.y) * 3.2 - mSm.vy) * 0.40;
    } else {
      mSm.vx *= 0.9; mSm.vy *= 0.9;
    }

    var speed = Math.hypot(mSm.vx, mSm.vy);
    var strength = FLOW_PRESENCE + Math.min(speed * 0.09, 0.7) * FLOW_VELBONUS;
    var nvx = speed > 0.001 ? mSm.vx / speed : 0;
    var nvy = speed > 0.001 ? mSm.vy / speed : 0;
    var r2 = FLOW_RADIUS * FLOW_RADIUS * 0.5;
    var reach = Math.ceil(FLOW_RADIUS * 1.6 / FLOW_CELL);
    var ci = Math.round(mSm.x / FLOW_CELL), cj = Math.round(mSm.y / FLOW_CELL);
    var peak = 0;

    fWas.set(fInf);
    for (var j = 0; j < fh; j++) {
      var rowNear = ptr.on && Math.abs(j - cj) <= reach;
      for (var i = 0; i < fw; i++) {
        var k = j * fw + i;
        var v = fInf[k] * FLOW_DECAY;
        fVx[k] *= FLOW_DECAY;
        fVy[k] *= FLOW_DECAY;
        if (rowNear && Math.abs(i - ci) <= reach) {
          var dx = i * FLOW_CELL - mSm.x, dy = j * FLOW_CELL - mSm.y;
          var infl = Math.exp(-(dx * dx + dy * dy) / r2) - 0.01;
          if (infl > 0) {
            var add = infl * strength;
            if (add > v) v = add;
            var blend = infl * Math.min(strength, 0.5) * 0.35;
            fVx[k] += (nvx - fVx[k]) * blend;
            fVy[k] += (nvy - fVy[k]) * blend;
          }
        }
        fInf[k] = v;
      }
    }

    for (var d = 0; d < DIFFUSE; d++) { relax(fInf); relax(fVx); relax(fVy); }

    for (var m2 = 0; m2 < fInf.length; m2++) {
      if (fInf[m2] > peak) peak = fInf[m2];
      var step = Math.abs(fInf[m2] - fWas[m2]);
      if (step > most) most = step;
    }
    flowEnergy = peak;
    /* Too weak to bend anything any more: gone, and one more picture is drawn
       without it. */
    if (!ptr.on && peak < THRESH) { fInf.fill(0); fVx.fill(0); fVy.fill(0); flowEnergy = 0; return was > 0; }
    return most > 0.0005 || speed > 0.05;
  }

  /* Relaxation. A disturbance in water does not stay where it was put: it
     spreads and flattens. One separable 1-2-1 pass per call, run DIFFUSE
     times per frame. This is what makes the effect read as a wave rather
     than a stamp — wider and gentler WITHOUT touching the pointer tracking,
     so nothing lags behind the hand. */
  function relax(a) {
    var i, j, k;
    for (j = 0; j < fh; j++) {
      var row = j * fw;
      for (i = 0; i < fw; i++) {
        k = row + i;
        fTmp[k] = (a[i > 0 ? k - 1 : k] + 2 * a[k] + a[i < fw - 1 ? k + 1 : k]) * 0.25;
      }
    }
    for (j = 0; j < fh; j++) {
      var row2 = j * fw;
      for (i = 0; i < fw; i++) {
        k = row2 + i;
        a[k] = (fTmp[j > 0 ? k - fw : k] + 2 * fTmp[k] + fTmp[j < fh - 1 ? k + fw : k]) * 0.25;
      }
    }
  }

  /* Bilinear read. Returns influence in .i and the remembered direction. */
  var _fs = { i: 0, x: 0, y: 0 };
  function flowAt(px, py) {
    var gx = px / FLOW_CELL, gy = py / FLOW_CELL;
    var i0 = gx | 0, j0 = gy | 0;
    if (i0 < 0 || j0 < 0 || i0 >= fw - 1 || j0 >= fh - 1) { _fs.i = 0; _fs.x = 0; _fs.y = 0; return _fs; }
    var tx = gx - i0, ty = gy - j0;
    var a = j0 * fw + i0, b = a + 1, c = a + fw, d = c + 1;
    var w0 = (1 - tx) * (1 - ty), w1 = tx * (1 - ty), w2 = (1 - tx) * ty, w3 = tx * ty;
    _fs.i = fInf[a] * w0 + fInf[b] * w1 + fInf[c] * w2 + fInf[d] * w3;
    _fs.x = fVx[a] * w0 + fVx[b] * w1 + fVx[c] * w2 + fVx[d] * w3;
    _fs.y = fVy[a] * w0 + fVy[b] * w1 + fVy[c] * w2 + fVy[d] * w3;
    return _fs;
  }

  /* ---- the lens, on the graphics card -----------------------------------
     The scene is given to the card as a picture, and a pane's patch of it
     comes back through a net of points, each moved by what the field holds
     there. Nothing is read back from the card and no point of the patch is
     worked out here: only the net's own points are. */
  var lens = null, lensOff = false;
  function lensReady() {
    if (lens) return true;
    if (lensOff) return false;
    var c = document.createElement('canvas'), gl = null;
    try { gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false }); } catch (e) {}
    if (!gl) { lensOff = true; return false; }
    function shader(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src); gl.compileShader(sh);
      return sh;
    }
    var prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER,
      'attribute vec4 a;varying vec2 v;void main(){v=a.zw;gl_Position=vec4(a.xy,0.,1.);}'));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER,
      '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
      'uniform sampler2D s;varying vec2 v;void main(){gl_FragColor=texture2D(s,v);}'));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { lensOff = true; return false; }
    gl.useProgram(prog);
    var at = gl.getAttribLocation(prog, 'a');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    /* The canvas holds ink times its own alpha, and so does the picture. */
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    lens = { c: c, gl: gl, most: gl.getParameter(gl.MAX_TEXTURE_SIZE), points: new Float32Array(0), net: '' };
    /* A card that takes its picture back gives a new lens the next time. */
    c.addEventListener('webglcontextlost', function () { lens = null; });
    return true;
  }

  /* Does a pane have the pointer in it, or is one still letting go of it? */
  function lensWanted() {
    for (var g = 0; g < glassEls.length; g++) {
      if (engage.get(glassEls[g])) return true;
      var rc = glassBox[g];
      if (ptr.on && glassOn[g] > 0 && ptr.x >= rc.left && ptr.x <= rc.right && ptr.y >= rc.top && ptr.y <= rc.bottom) return true;
    }
    return false;
  }

  /* The scene as it is on the canvas now, to the card. */
  function lensSource() {
    if (!lensReady() || Math.max(canvas.width, canvas.height) > lens.most) return false;
    try { lens.gl.texImage2D(lens.gl.TEXTURE_2D, 0, lens.gl.RGBA, lens.gl.RGBA, lens.gl.UNSIGNED_BYTE, canvas); }
    catch (e) { return false; }
    return true;
  }

  /* Whether a pane is still taking hold of the pointer or letting go of it. */
  var engaging = false;

  function drawGlassLenses() {
    engaging = false;
    if (!snapFresh || !lens || flowEnergy < THRESH) return;
    var gl = lens.gl;

    /* The disturbed region. Outside it displacement is zero, so the flat
       scene already IS the right answer. */
    var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    for (var j = 0; j < fh; j++) {
      for (var i = 0; i < fw; i++) {
        if (fInf[j * fw + i] > THRESH) {
          var px0 = i * FLOW_CELL, py0 = j * FLOW_CELL;
          if (px0 < minX) minX = px0; if (px0 > maxX) maxX = px0;
          if (py0 < minY) minY = py0; if (py0 > maxY) maxY = py0;
        }
      }
    }
    if (maxX < minX) return;
    minX -= FLOW_CELL; minY -= FLOW_CELL; maxX += FLOW_CELL * 2; maxY += FLOW_CELL * 2;

    var LAT = 8;                       /* the net's spacing, px              */

    for (var g = 0; g < glassEls.length; g++) {
      var el = glassEls[g];
      var rc = glassBox[g];

      /* Is the cursor inside THIS frame? Tracked per pane, and eased, so the
         answer is never a hard yes/no on any single frame. */
      var inside = ptr.on && rc.width > 0 && glassOn[g] > 0 &&
                   ptr.x >= rc.left && ptr.x <= rc.right &&
                   ptr.y >= rc.top && ptr.y <= rc.bottom;
      var eng = engage.get(el) || 0;
      if (Math.abs((inside ? 1 : 0) - eng) > 0.004) engaging = true;
      eng += ((inside ? 1 : 0) - eng) * (inside ? ENGAGE_IN : ENGAGE_OUT);
      if (eng < 0.004) eng = 0;
      engage.set(el, eng);
      if (!eng) continue;

      if (!rc.width || rc.bottom < 0 || rc.top > H || rc.right < 0 || rc.left > W) continue;

      /* Does the field reach this pane at all? */
      if (rc.right < minX || rc.left > maxX || rc.bottom < minY || rc.top > maxY) continue;

      /* The WHOLE pane goes through the net, not just the disturbed part: a
         partial patch left the rest of the pane showing the untouched scene,
         which read as a second, static layer sitting under the moving one.
         Where the field is quiet the points stay where they are, so those
         pixels come through unchanged: one coherent image, always. */
      var ax = Math.max(rc.left, 0), ay = Math.max(rc.top, 0);
      var bx = Math.min(rc.right, W), by = Math.min(rc.bottom, H);
      var bw = Math.round(bx - ax), bh = Math.round(by - ay);
      if (bw < 4 || bh < 4) continue;
      ax = Math.round(ax); ay = Math.round(ay);

      var amp = (glassWide[g] ? 1 : 0.5) * eng;   /* small chrome bends less */

      /* --- the net: a point every LAT px, and where each looks ------------
         A point of the patch shows the scene from a little way off: by how
         much is worked out at the net's points and runs evenly between
         them, so the patch is continuous by construction. Near the rim a
         point looks beyond the pane, and finds the scene there. */
      var lw = Math.ceil(bw / LAT) + 1, lh = Math.ceil(bh / LAT) + 1;
      if (lens.points.length < lw * lh * 4) lens.points = new Float32Array(lw * lh * 4);
      var pts = lens.points, n = 0;
      for (var lj = 0; lj < lh; lj++) {
        for (var li = 0; li < lw; li++) {
          var wx = ax + li * LAT, wy = ay + lj * LAT;
          var f = flowAt(wx, wy);
          /* NO wall pinning. Fading the displacement to zero at the rim was
             tried and is worse: the middle moves while the edges sit still,
             which is precisely what reads as a static layer underneath. A
             real lens cuts the image at its own rim: inside is displaced,
             outside is not, and they do not line up. The pane is bent edge
             to edge. */
          /* Amplitudes scale WITH the radius, so shrinking the brush thins
             the effect instead of leaving a small patch bending as hard as a
             big one. 62px was the reference the constants were tuned at. */
          var inf = f.i * amp * (FLOW_RADIUS / 62);
          if (inf > 1) inf = 1;              /* the field cannot overdrive   */
          var ox = 0, oy = 0;
          if (inf > 0.003) {
            /* 1. drag along the direction the hand was travelling */
            ox = -f.x * inf * DISTORT;
            oy = -f.y * inf * DISTORT;
            var rx = wx - mSm.x, ry = wy - mSm.y;
            var rl = Math.sqrt(rx * rx + ry * ry);
            /* 2. tangential shear: the vortex, as a bounded offset */
            if (SWIRL_PX && rl > 0.5) {
              ox += (-ry / rl) * inf * SWIRL_PX;
              oy += (rx / rl) * inf * SWIRL_PX;
            }
            /* 3. the lens. prof is flat at the centre and flat again at the
                  rim, with no kink at either end, so nothing is ever pierced.
                  It also vanishes as rl -> 0, which removes the singularity
                  the old radial pull had at the exact centre. */
            if (rl < LENS_R) {
              var t = 1 - (rl * rl) / (LENS_R * LENS_R);
              var prof = t * t;
              var m = 1 + LENS_MAG * inf * prof;
              var pull = rl / m - rl;
              if (rl > 0.001) { ox += pull * rx / rl; oy += pull * ry / rl; }
            }
          }
          /* Where the point is in the patch, and where in the scene it looks. */
          pts[n++] = li * LAT / bw * 2 - 1;
          pts[n++] = 1 - lj * LAT / bh * 2;
          pts[n++] = (wx + ox) / W;
          pts[n++] = (wy + oy) / H;
        }
      }

      /* --- the patch, drawn by the card at the canvas's own detail ------- */
      var dw = Math.round(bw * DPR), dh = Math.round(bh * DPR);
      if (lens.c.width < dw) lens.c.width = dw;
      if (lens.c.height < dh) lens.c.height = dh;
      if (lens.net !== lw + 'x' + lh) {
        var tri = new Uint16Array((lw - 1) * (lh - 1) * 6), q = 0;
        for (var tj = 0; tj < lh - 1; tj++) {
          for (var ti = 0; ti < lw - 1; ti++) {
            var a0 = tj * lw + ti, c0 = a0 + lw;
            tri[q++] = a0; tri[q++] = a0 + 1; tri[q++] = c0;
            tri[q++] = a0 + 1; tri[q++] = c0 + 1; tri[q++] = c0;
          }
        }
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, tri, gl.DYNAMIC_DRAW);
        lens.net = lw + 'x' + lh; lens.count = tri.length;
      }
      gl.viewport(0, lens.c.height - dh, dw, dh);
      gl.bufferData(gl.ARRAY_BUFFER, pts.subarray(0, n), gl.DYNAMIC_DRAW);
      gl.drawElements(gl.TRIANGLES, lens.count, gl.UNSIGNED_SHORT, 0);

      var rad = Math.min(glassRad[g], rc.width / 2, rc.height / 2);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(rc.left, rc.top, rc.width, rc.height, rad);
      ctx.clip();
      /* Clear first: the canvas is ink on transparency, so compositing the
         patch source-over would leave the flat scene underneath. */
      ctx.clearRect(ax, ay, bw, bh);
      ctx.drawImage(lens.c, 0, 0, dw, dh, ax, ay, bw, bh);
      ctx.restore();
    }
  }

  /* The wall's own life is drawn thirty times a second: its mockups resolve
     slowly, and more would be work nobody sees. While the page scrolls or a
     pane moves, the wall and the patches under the panes have to keep up
     with them: then a picture is drawn with every frame the screen shows, as
     long as drawing one is quick here (cost, the time the last ones took). */
  var lastFrameAt = 0, FRAME_MS = 1000 / 30;
  var keepUntil = 0, scrolledAt = 0, flowedAt = 0, flowing = false, cost = 0, QUICK = 4;

  /* A mockup that resolves goes up over the first RISE of its time, stays
     resolved to HOLD, long enough to read the interface that has just
     assembled, and comes down over the rest. */
  var RISE = 0.20, HOLD = 0.62;
  function resolved(part) {
    var e = part < RISE ? part / RISE : part < HOLD ? 1 : 1 - (part - HOLD) / (1 - HOLD);
    return e * e * (3 - 2 * e);
  }

  function tick(now) {
    rafId = 0;
    var clock = performance.now();
    var scrolling = clock - scrolledAt < 120, kept = now < keepUntil;
    if (!((scrolling || kept) && cost < QUICK) && now - lastFrameAt < FRAME_MS) { schedule(); return; }
    lastFrameAt = now;
    blinking = clock - lastMove < 2500;
    var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016; lastT = now;
    /* The field keeps its own time, thirty steps a second, whatever the pace
       of the pictures. */
    if (now - flowedAt > FRAME_MS - 2) { flowedAt = now; flowing = flowStep(); }

    /* Whether this picture differs from the last one: only then is it drawn. */
    var fresh = scrolling || kept || flowing || engaging || glassMoved;

    var target = {}, next = Infinity;
    for (var a = autos.length - 1; a >= 0; a--) {
      var ev = autos[a], part = (now - ev.t0) / ev.dur;
      if (part >= 1) { autos.splice(a, 1); continue; }
      target[ev.i] = Math.max(target[ev.i] || 0, resolved(part));
      if (part >= RISE && part < HOLD) next = Math.min(next, ev.t0 + ev.dur * HOLD - now); else next = 0;
    }
    for (var i = 0; i < frames.length; i++) {
      var f = frames[i], to = target[i] || 0;
      if (Math.abs(to - f.r) > 0.0025) { f.r += (to - f.r) * Math.min(1, dt * 9); fresh = true; }
      else if (f.r !== to) { f.r = to; fresh = true; }
      if (f.r > 0.985 && blinking) { f.t += dt; fresh = true; }
    }
    /* Drawn a moment ago for a pane that moved (see __bgPoke): not again in
       the same frame. */
    if (fresh && performance.now() - drawnAt >= 5) render();

    if (fresh || engaging || glassMoved) schedule();
    else {
      /* A still picture. The next one is due when a mockup starts to come
         down, or never, until something stirs. */
      lastT = 0;
      if (autos.length && next > 0) { clearTimeout(restTimer); restTimer = setTimeout(schedule, next); }
      else if (autos.length) schedule();
    }
  }

  /* Starts a mockup, and sets the timer for the next one: a few are always
     under way, for as long as there is somebody there. */
  function armAuto() {
    clearTimeout(autoTimer);
    autoTimer = 0;
    if (reduced() || document.hidden || hidden() || performance.now() - sign > LIFE * 1000) return;
    autoTimer = setTimeout(function () {
      layoutPositions();
      var under = {};
      autos.forEach(function (ev) { under[ev.i] = true; });
      var free = [], able = 0;
      frames.forEach(function (f, i) {
        if (f.sy <= -40 || f.sy + f.h >= H + 40 || outside(f) < 0.35) return;
        able++;
        if (!under[i]) free.push(i);
      });
      /* No more than half of those that could. */
      if (free.length && autos.length < Math.min(TOUCH_ONLY ? 2 : 5, Math.ceil(able / 2))) {
        autos.push({ i: free[Math.floor(Math.random() * free.length)], t0: performance.now(), dur: 3200 + Math.random() * 2600 });
        schedule();
      }
      armAuto();
    }, (600 + Math.random() * 1500) * (TOUCH_ONLY ? 2.5 : 1));
  }

  /* A sign of the visitor: the wall lives on, or takes up again. */
  function stir() {
    sign = performance.now();
    if (!autoTimer) armAuto();
  }

  function schedule() { if (!rafId && !document.hidden && !reduced() && !hidden()) rafId = requestAnimationFrame(tick); }

  /* For a visitor who asked for less motion, one fixed composition: the top
     left resolved, the rest still pencil. What was under way stops. */
  function renderStatic() {
    cancelAnimationFrame(rafId); clearTimeout(restTimer); clearTimeout(autoTimer);
    rafId = 0; autoTimer = 0; autos = [];
    layoutPositions();
    for (var i = 0; i < frames.length; i++) {
      var f = frames[i];
      var d = Math.hypot((f.x + f.w / 2) - W * 0.16, (f.sy + f.h / 2) - H * 0.30);
      f.r = smoothstep(Math.max(W, H) * 0.42, 60, d);
      f.t = 0.4;
    }
    render();
  }

  var recalled = false;
  function resize() {
    if (hidden()) { if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } return; }
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    readTokens(); buildLayout(); flowResize();
    if (!recalled) { recalled = true; recallWall(); }
    measureColumn();
    if (reduced()) renderStatic(); else { render(); stir(); schedule(); }
  }

  window.addEventListener('pointermove', function (e) {
    if (reduced()) return;
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; lastMove = performance.now();
    stir(); schedule();
  }, { passive: true });
  ['pointerdown', 'keydown', 'focus'].forEach(function (type) { window.addEventListener(type, stir, { passive: true }); });
  document.addEventListener('pointerleave', function () { ptr.on = false; schedule(); });
  window.addEventListener('blur', function () { ptr.on = false; schedule(); });
  /* A finger that has lifted, or that the page took for a scroll, is no
     pointer any more: the field lets go of the place it was at. */
  function lifted(e) { if (e.pointerType !== 'mouse') { ptr.on = false; schedule(); } }
  window.addEventListener('pointerup', lifted, { passive: true });
  window.addEventListener('pointercancel', lifted, { passive: true });
  /* The wall drifts at SCROLL_FAC of the page, wrapping on its period, and is
     drawn again for as long as the page goes on scrolling (see tick). */
  window.addEventListener('scroll', function () {
    if (reduced()) return;
    scrolledAt = performance.now();
    stir(); schedule();
  }, { passive: true });

  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { scanGlass(); resize(); }, 150);
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } }
    else if (!W || hidden()) return;
    else if (reduced()) renderStatic();
    else { lastT = 0; render(); stir(); schedule(); }
  });
  if (mqReduce.addEventListener) mqReduce.addEventListener('change', resize);
  /* The wall is written down when the page is left, and as soon as it is known
     that it will be: the next page may already be reading it. */
  window.addEventListener('pageswap', keepWall);
  window.addEventListener('pagehide', keepWall);
  /* A page that is shown long after it was drawn (the browser had kept it, or
     had made it ready before it was opened) takes the wall up from the page
     just left, like any other. */
  function takeUp() {
    if (hidden() || reduced()) return;
    if (W !== window.innerWidth || H !== window.innerHeight) resize();
    recallWall(); render(); stir(); schedule();
  }
  window.addEventListener('pageshow', function (e) { if (e.persisted) takeUp(); });
  if (document.prerendering) document.addEventListener('prerenderingchange', takeUp, { once: true });

  /* The site's theme toggle rewrites data-theme; the ink must follow. (Where
     the wall is not drawn, it is read when the wall first is.) */
  new MutationObserver(function () {
    if (!W || hidden()) return;
    readTokens();
    if (reduced()) renderStatic(); else { render(); schedule(); }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* For what moves a pane without the page scrolling: draw now, in step with
     it, and keep drawing for as long as it says the move lasts (ms). */
  window.__bgPoke = function (ms) {
    if (!W || reduced() || document.hidden || hidden()) return;
    if (ms) keepUntil = Math.max(keepUntil, performance.now() + ms);
    render();
    schedule();
  };

  /* The blocks of a page that has just come up into place (.enter, in
     _sass/_motion.scss) and take their panes with them. They set off with the
     first frame, which may be long in coming: until then nothing moves, and
     the wall would take the panes for gone. */
  document.addEventListener('animationstart', function (e) {
    if (e.animationName !== 'enter') return;
    keepUntil = Math.max(keepUntil, performance.now() + 420);
    schedule();
  });
  var enters = document.documentElement.classList.contains('enter');
  if (enters) keepUntil = performance.now() + 620;          /* already on their way */

  /* Where a page is shown before this has run, the wall would be seen
     arriving all at once: it comes in softly instead (.is-late, in
     _sass/_bg.scss). So on a page loaded again, and on an iPad, where such a
     page has no wall in its first frame. A page that has just come up into
     place fades its wall in anyway, slowly enough for a moment not to show. */
  function start(late) {
    if (late) canvas.classList.add('is-late');
    scanGlass();
    resize();
  }
  if (hidden()) window.addEventListener('drawn', function () { if (!hidden()) start(true); }, { once: true });
  var shown = 0;
  try { shown = performance.getEntriesByType('paint')[0].startTime; } catch (e) {}
  start(shown > 0 && performance.now() - shown > (enters ? 300 : 0));
})();
