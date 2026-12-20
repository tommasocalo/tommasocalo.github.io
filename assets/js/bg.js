/* Ambient background. One piece ships: SKETCH — pencil wireframes that
 * resolve into UI where the pointer passes, with the fluid-glass optics for
 * the cards layered in. The exploration alternatives (isobars, marginalia,
 * streamlines) were removed once the choice settled; they live in git
 * history, reachable with `git log -- assets/js/bg.js`.
 */
var ART = (document.getElementById('bg') || {}).dataset
        ? (document.getElementById('bg').dataset.art || 'sketch') : 'sketch';

/* =====================================================================
 * 4 — SKETCH.  Language: the owner's own research.
 *
 * A wall of pencil wireframes is pinned across the viewport. Where the
 * pointer passes, the nearest mockups RESOLVE — wobbly pencil boxes ease
 * into crisp components: a nav bar, inputs with a blinking caret, a bar
 * chart, toggles, buttons — each part arriving in reading order. Walk
 * away and they relax back into sketch.
 *
 * This is sketch-to-UI, which is literally what he researches. No caption
 * needed. It is local and slightly organic (every mockup has its own seed
 * and cascade), but it REVEALS no ink: the sketches are already there at
 * full extent, only their state changes — and the static column mask still
 * keeps the reading measure quiet.
 *
 * Cost model: the pencil jitter is seeded, not animated, so a settled
 * frame is a still image. The loop runs only while some mockup is easing
 * (or a caret is blinking just after a move) and then STOPS — parked
 * cursor means genuinely zero CPU, not "cheap".
 * ===================================================================== */
(function () {
  if (ART !== 'sketch') return;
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
  var rafId = 0, lastMove = 0, blinking = false, lastT = 0;
  /* The wall is a vertically tiling pattern (period P) drawn at a parallax
     fraction of the page scroll — pinned-to-glass read as a sticker, and the
     mockups you resolved scrolled away for good. Wrapping brings them back. */
  var SCROLL_FAC = 0.35, P = 0, STRIDE = 0;
  /* Spontaneous life: every few seconds one mockup part-resolves on its own
     and relaxes again, so the wall is generative even with the mouse parked.
     Woken by a timer, so between events the loop still stops completely. */
  var autos = [], autoTimer = 0;
  var INK = [25, 28, 32], ACC = [53, 126, 221];
  var RADIUS = 300;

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
  }
  function ink(al) { return 'rgba(' + INK[0] + ',' + INK[1] + ',' + INK[2] + ',' + al + ')'; }
  function acc(al) { return 'rgba(' + ACC[0] + ',' + ACC[1] + ',' + ACC[2] + ',' + al + ')'; }
  function acc2() { return 'rgb(' + ACC[0] + ',' + ACC[1] + ',' + ACC[2] + ')'; }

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

  function buildLayout() {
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
  }

  /* ---- pencil: rough.js-style strokes, jitter seeded not animated ----- */
  function pLine(x1, y1, x2, y2, s, jit, over) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    var o1 = over * (0.4 + h1(s) * 0.8), o2 = over * (0.4 + h1(s + 7) * 0.8);
    var sx = x1 - ux * o1, sy = y1 - uy * o1, ex = x2 + ux * o2, ey = y2 + uy * o2;
    var nx = -uy, ny = ux;
    var m1 = h2(s + 1) * jit, m2 = h2(s + 2) * jit;
    ctx.moveTo(sx + nx * h2(s + 3) * jit * .4, sy + ny * h2(s + 3) * jit * .4);
    ctx.bezierCurveTo(sx + dx * .33 + nx * m1, sy + dy * .33 + ny * m1,
      sx + dx * .66 + nx * m2, sy + dy * .66 + ny * m2, ex, ey);
  }
  function pRect(x, y, w, h, s, jit, over, passes) {
    ctx.beginPath();
    for (var p = 0; p < passes; p++) {
      var q = s + p * 13.7;
      pLine(x, y, x + w, y, q, jit, over);
      pLine(x + w, y, x + w, y + h, q + 1.1, jit, over);
      pLine(x + w, y + h, x, y + h, q + 2.2, jit, over);
      pLine(x, y + h, x, y, q + 3.3, jit, over);
    }
    ctx.stroke();
  }
  function pHatch(x, y, w, h, s, jit, step) {
    ctx.beginPath();
    for (var d = -h; d < w; d += step) {
      var x1 = x + d, y1 = y + h, x2 = x + d + h, y2 = y;
      var cx1 = Math.max(x, x1), cx2 = Math.min(x + w, x2);
      if (cx2 <= cx1) continue;
      var t1 = (cx1 - x1) / (x2 - x1), t2 = (cx2 - x1) / (x2 - x1);
      pLine(cx1, y1 + (y2 - y1) * t1, cx2, y1 + (y2 - y1) * t2, s + d, jit * .6, 1.5);
    }
    ctx.stroke();
  }

  function smoothstep(e0, e1, x) { var t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

  /* ---- one part, cross-faded from sketch (r=0) to component (r=1) ----- */
  function drawPart(f, p, r) {
    var x = f.x + p.x * f.w, y = f.sy + p.y * f.h, w = p.w * f.w, h = p.h * f.h;
    var s = f.seed + p.x * 31.7 + p.y * 57.3;
    var jit = (1 - r) * 2.6 + 0.15, over = (1 - r) * 5.0;

    if (r < 0.985) {
      ctx.strokeStyle = ink((1 - r) * 0.21);
      ctx.lineWidth = 1;
      if (p.k === 'text') {
        var n = p.n || 3;
        ctx.beginPath();
        for (var i = 0; i < n; i++) {
          var ly = y + (n === 1 ? h / 2 : h * (i + .5) / n);
          var lw = w * (i === n - 1 ? 0.55 : (0.82 + h1(s + i) * 0.18));
          pLine(x, ly, x + lw, ly, s + i * 5.1, jit * .8, over * .5);
        }
        ctx.stroke();
      } else {
        pRect(x, y, w, h, s, jit, over, r < 0.5 ? 2 : 1);
        if (p.k === 'img' || p.k === 'chart') {
          ctx.strokeStyle = ink((1 - r) * 0.11);
          pHatch(x + 2, y + 2, w - 4, h - 4, s + 3, jit, 11);
        }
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

  function drawFrame(f) {
    var r = f.r;
    if (r < 0.985) {
      ctx.strokeStyle = ink((1 - r) * 0.14); ctx.lineWidth = 1;
      pRect(f.x, f.sy, f.w, f.h, f.seed, (1 - r) * 3.0 + 0.2, (1 - r) * 7, 1);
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
        off: Math.round((wallBase + (window.scrollY || 0) * SCROLL_FAC) % P),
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

  /* The wireframes no longer answer the pointer. Each one resolves on its
     own, on its own schedule — see armAuto(). Hover-driven resolution made
     the wall feel like a cursor toy; cycling on its own makes it a place
     where interfaces are being drawn while you happen to be looking. */

  /* Column attenuation, painted into the pixels. Mirrors the retired CSS
     mask (full ink beyond 560px from centre, 30% across the reading column)
     but lives IN the scene: the fluid displaces attenuated content instead
     of sliding underneath a frozen screen-space alpha ramp. */
  var colGrad = null;
  function buildColGrad() {
    var c = W / 2, inn = 430, out = 560, erase = 1 - 0.30;
    colGrad = ctx.createLinearGradient(0, 0, W, 0);
    function st(px, a) { colGrad.addColorStop(Math.min(1, Math.max(0, px / W)), 'rgba(0,0,0,' + a + ')'); }
    st(0, 0); st(c - out, 0); st(c - inn, erase); st(c + inn, erase); st(c + out, 0); st(W, 0);
  }

  function render() {
    var began = performance.now();
    layoutPositions();
    /* Where each pane is, and how much of it is there. */
    var sig = '', gi, gr, ga;
    for (gi = 0; gi < glassEls.length; gi++) {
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
      drawFrame(f);
    }
    /* The scene goes to the lens BEFORE the column is quieted, and only when
       a pane has the pointer in it. Behind a glass pane the sketch is at full
       strength: the pane's own tint is what protects the text there, and
       attenuating underneath as well left the lens with almost nothing to
       bend (measured: alpha 0.61/255 under a card). */
    snapFresh = flowEnergy > 0.012 && lensWanted() && lensSource();

    if (!colGrad) buildColGrad();
    ctx.save();
    /* The column is quieted EXCEPT under the glass panes, punched out as
       even-odd holes. Under a pane the sketch stays at full strength, which
       is also exactly what the lens samples, so a bent patch and the flat
       scene around it can never disagree in brightness. */
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    var partial = [];
    for (gi = 0; gi < glassEls.length; gi++) {
      ga = glassOn[gi];
      if (!ga) continue;
      gr = glassBox[gi];
      var grad2 = Math.min(glassRad[gi], gr.width / 2, gr.height / 2);
      ctx.roundRect(gr.left, gr.top, gr.width, gr.height, grad2);
      if (ga < 1) partial.push([gr, grad2, ga]);
    }
    ctx.clip('evenodd');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = colGrad;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    /* THE GLASS IS A LENS under the pointer: the scene behind the pane the
       pointer is in is drawn again through the field the pointer has left
       (see FLOWMAP). */
    var lensed = drawGlassLenses();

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
      ctx.fillStyle = colGrad;
      ctx.fillRect(pr.left, pr.top, pr.width, pr.height);
      ctx.restore();
    }

    /* The panes are drawn where they were found. One that has moved or faded
       since the frame before is still on its way, and gets another frame. */
    glassMoved = sig !== glassSig;
    glassSig = sig;
    drawnAt = performance.now();
    cost += (drawnAt - began - cost) * 0.2;
    return lensed;
  }

  var GLASS_SEL = '.cover, .news--home .news-timeline__item, .footer-links, #everything-else > a, .social-link, .theme-toggle--float';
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
  var fw = 0, fh = 0, fInf = null, fVx = null, fVy = null, fTmp = null, flowEnergy = 0;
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
    flowEnergy = 0;
    mSm.x = -1;
  }

  function flowStep() {
    if (!fInf) return;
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

    for (var m2 = 0; m2 < fInf.length; m2++) if (fInf[m2] > peak) peak = fInf[m2];
    flowEnergy = peak;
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

  function drawGlassLenses() {
    if (!snapFresh || !lens || flowEnergy < 0.012) return false;
    var gl = lens.gl;

    /* The disturbed region. Outside it displacement is zero, so the flat
       scene already IS the right answer. */
    var THRESH = 0.012;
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
    if (maxX < minX) return false;
    minX -= FLOW_CELL; minY -= FLOW_CELL; maxX += FLOW_CELL * 2; maxY += FLOW_CELL * 2;

    var LAT = 8;                       /* the net's spacing, px              */
    var any = false;

    for (var g = 0; g < glassEls.length; g++) {
      var el = glassEls[g];
      var rc = glassBox[g];

      /* Is the cursor inside THIS frame? Tracked per pane, and eased, so the
         answer is never a hard yes/no on any single frame. */
      var inside = ptr.on && rc.width > 0 && glassOn[g] > 0 &&
                   ptr.x >= rc.left && ptr.x <= rc.right &&
                   ptr.y >= rc.top && ptr.y <= rc.bottom;
      var eng = engage.get(el) || 0;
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
      any = true;
    }
    return any;
  }

  /* The wall's own life is drawn thirty times a second: its mockups resolve
     slowly, and more would be work nobody sees. While the page scrolls or a
     pane moves, the wall and the patches under the panes have to keep up
     with them: then a picture is drawn with every frame the screen shows, as
     long as drawing one is quick here (cost, the time the last ones took). */
  var lastFrameAt = 0, FRAME_MS = 1000 / 30;
  var keepUntil = 0, scrolledAt = 0, flowedAt = 0, cost = 0, QUICK = 4;
  function tick(now) {
    rafId = 0;
    var following = (performance.now() - scrolledAt < 120 || now < keepUntil) && cost < QUICK;
    if (!following && now - lastFrameAt < FRAME_MS) { schedule(); return; }
    lastFrameAt = now;
    blinking = (performance.now() - lastMove) < 2500;
    var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016; lastT = now;
    layoutPositions();
    /* The field keeps its own time, thirty steps a second, whatever the pace
       of the pictures. */
    if (now - flowedAt > FRAME_MS - 2) { flowedAt = now; flowStep(); }

    /* Autonomous events: a bell of resolution, up and back down. */
    var autoT = {};
    for (var a = autos.length - 1; a >= 0; a--) {
      var ev = autos[a], pr = (now - ev.t0) / ev.dur;
      if (pr >= 1) { autos.splice(a, 1); continue; }
      /* Trapezoid, not a sine: rise, HOLD fully resolved, fall. The hold is
         what lets you actually read the interface that just assembled. */
      var env = pr < 0.20 ? pr / 0.20
              : pr < 0.62 ? 1
              : 1 - (pr - 0.62) / 0.38;
      autoT[ev.i] = Math.max(autoT[ev.i] || 0, env * env * (3 - 2 * env));
    }

    var busy = autos.length > 0 || flowEnergy > 0.012;
    for (var i = 0; i < frames.length; i++) {
      var f = frames[i], tg = autoT[i] || 0;
      f.r += (tg - f.r) * Math.min(1, dt * 9);
      if (Math.abs(tg - f.r) > 0.0025) busy = true;
      else f.r = tg;
      if (f.r > 0.985 && blinking) { f.t += dt; busy = true; }
    }
    /* Drawn a moment ago for a pane that moved (see __bgPoke): not again in
       the same frame. */
    if (performance.now() - drawnAt < 5 || render()) busy = true;
    if (glassMoved || now < keepUntil) busy = true;
    if (busy && !reduced()) schedule();
    else lastT = 0;                                     /* settled: 0% CPU */
  }

  function armAuto() {
    clearTimeout(autoTimer);
    autoTimer = setTimeout(function () {
      if (!reduced() && !document.hidden && !hidden() && frames.length) {
        layoutPositions();
        var vis = [];
        for (var i = 0; i < frames.length; i++) {
          if (frames[i].sy > -40 && frames[i].sy + frames[i].h < H + 40) vis.push(i);
        }
        /* Never re-trigger one that is already mid-cycle, and keep a few
           running at once so the wall is always quietly working. */
        var busyIdx = {};
        for (var q = 0; q < autos.length; q++) busyIdx[autos[q].i] = 1;
        var free = vis.filter(function (n) { return !busyIdx[n]; });
        if (free.length && autos.length < (TOUCH_ONLY ? 2 : 5)) {
          autos.push({ i: free[Math.floor(Math.random() * free.length)],
                       t0: performance.now(), dur: 3200 + Math.random() * 2600 });
          schedule();
        }
      }
      armAuto();
    }, (600 + Math.random() * 1500) * (TOUCH_ONLY ? 2.5 : 1));
  }
  function schedule() { if (!rafId && !document.hidden && !hidden()) rafId = requestAnimationFrame(tick); }

  /* Reduced motion: a fixed, deliberate composition — top-left resolved,
     the rest still pencil. Not a blank canvas, not a stopped animation. */
  function renderStatic() {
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
    colGrad = null;                       /* width changed: rebuild the ramp */
    if (reduced()) renderStatic(); else { render(); schedule(); }
  }

  window.addEventListener('pointermove', function (e) {
    if (reduced()) return;
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; lastMove = performance.now(); schedule();
  }, { passive: true });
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
    schedule();
  }, { passive: true });

  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 150); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } }
    else if (!reduced()) { lastT = 0; schedule(); }
  });
  mqReduce.addEventListener('change', resize);
  window.addEventListener('pagehide', keepWall);
  /* Back to a page the browser had kept: it takes the wall up from the page
     just left, like any other. */
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted || hidden() || reduced()) return;
    recallWall(); render(); schedule();
  });

  /* The site's theme toggle rewrites data-theme; the ink must follow. */
  new MutationObserver(function () {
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

  resize();
  /* A page loaded again has its wall at once (_sass/_bg.scss). Should this
     script have come after the page was first shown, the wall would be seen
     arriving all at once: it comes in softly instead. */
  try { if (performance.getEntriesByType('paint').length) canvas.classList.add('is-late'); } catch (e) {}
  scanGlass();
  window.addEventListener('resize', function () { setTimeout(scanGlass, 200); });
  armAuto();
})();
