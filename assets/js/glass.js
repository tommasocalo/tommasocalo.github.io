/* The glass of the site: what its stylesheet (_sass/_glass.scss) cannot do by
 * itself. The pieces are the buttons (the home page's three, the round social
 * buttons, the floating theme toggle) and the panes (the home page's cards
 * and its deck of news, the bar at the foot of every page).
 *
 *  - The lens. What is behind a piece bends at its rim, as it does behind a
 *    slab of glass with a rounded edge. The bending is worked out from the
 *    path of a ray through such a slab and given to the browser as a
 *    displacement map, which it applies to whatever the piece is over.
 *  - The light. Under a pointer the rim is lit from where the pointer is.
 *  - The touch. A press lights a button from the point that was touched.
 */
(function () {
  'use strict';

  function all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  var buttons = all('#everything-else > a, .social-link, .theme-toggle--float');
  var panes = all('.cover, .news--home .news-timeline__item, .footer-links');
  var els = buttons.concat(panes);
  if (!els.length) return;

  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var opaque = window.matchMedia('(prefers-reduced-transparency: reduce)');

  /* --- the lens -----------------------------------------------------------
   * The slab: a rim RIM of the piece's shorter side wide (between RIM_MIN
   * and RIM_MAX px) that rises by RISE of its width, steepest at the outline
   * and flat where it meets the top (ROUND sets how quickly it flattens), on
   * BASE of its width of flat glass, of refractive index INDEX. A ray coming
   * straight down meets the rim's slope, turns towards the middle of the
   * slab, and reaches the page behind a little further in: that distance is
   * what the map holds. It is greatest at the outline and gone where the rim
   * ends. The slope is gentle enough that the page behind is stretched at
   * the rim and never folded over, which would smear a pencil line that runs
   * along the rim into a band.
   *
   * Glass bends blue a little more than red. SPLIT is that difference, as a
   * share of the bending either side of green's: it is what puts a trace of
   * colour on a line where it turns at the rim. It takes three passes over a
   * piece where one would do, so only a piece of up to SMALL square px has
   * it. A larger one is a pane, whose veil would hide the colour anyway: all
   * its colours bend together, and its map is drawn at half the detail.
   */
  var RIM = 0.28, RIM_MIN = 6, RIM_MAX = 13, RISE = 0.45, ROUND = 3, BASE = 1.2, INDEX = 1.5, SPLIT = 0.1;
  var STEPS = 128;        /* samples across the rim                          */
  var FINE = 2;           /* map pixels per CSS pixel, for a small piece     */
  var SMALL = 20000;

  /* Only Chromium draws a backdrop through an SVG filter. Safari and Firefox
     accept the declaration and draw nothing, so CSS.supports cannot tell. */
  var brands = navigator.userAgentData && navigator.userAgentData.brands;
  var lenses = !!brands && brands.some(function (b) { return b.brand === 'Chromium'; }) && 'ResizeObserver' in window;

  /* How far inwards, in px, the page seen at each point across a rim b px
     wide lies: from the outline (first) to where the rim ends (last, 0). */
  function bend(b) {
    var out = new Float32Array(STEPS + 1), most = 0;
    for (var i = 0; i < STEPS; i++) {
      var u = 1 - (i + 0.5) / STEPS;
      var height = RISE * (1 - Math.pow(u, ROUND)), slope = RISE * ROUND * Math.pow(u, ROUND - 1);
      var met = Math.atan(slope), turned = met - Math.asin(Math.sin(met) / INDEX);
      out[i] = (BASE + height) * b * Math.tan(turned);
      if (out[i] > most) most = out[i];
    }
    return { at: out, most: most };
  }

  /* The map for a box w by h with corners of radius r and a rim b wide, at
     fine map pixels to the px: red is the shift along x and green the shift
     along y, as shares of the greatest shift, with half for none.

     A small piece has its map as one picture (whole). A pane's is not one
     picture the size of the pane. Away from the rim there is no shift, and
     along a straight side every line across the rim is the same as the one
     beside it. So it comes in parts, which the filter puts together on
     plain grey: a small picture for each corner, and for each side one line
     across the rim, to be stretched along the side. A browser sends a
     filter's pictures along with every frame it draws through it, and a
     picture the size of a pane cost each such frame several ms. */
  function chart(w, h, r, b, fine, whole) {
    var p = bend(b), ix = w / 2 - r, iy = h / 2 - r;
    var e = Math.ceil(Math.max(b, r));          /* the side of a corner's picture, px */

    /* The map from (x0, y0), n by m px, as a picture. */
    function part(x0, y0, n, m) {
      var W = Math.max(1, Math.round(n * fine)), H = Math.max(1, Math.round(m * fine));
      var c = document.createElement('canvas');
      c.width = W; c.height = H;
      var cx = c.getContext('2d'), im = cx.createImageData(W, H), d = im.data;
      for (var j = 0; j < H; j++) {
        for (var i = 0; i < W; i++) {
          var x = x0 + (i + 0.5) / fine - w / 2, y = y0 + (j + 0.5) / fine - h / 2;
          /* How far in from the outline this point is, and which way is out. */
          var qx = Math.abs(x) - ix, qy = Math.abs(y) - iy, nx, ny, deep;
          if (qx > 0 && qy > 0) { var l = Math.sqrt(qx * qx + qy * qy) || 1; deep = r - l; nx = qx / l; ny = qy / l; }
          else if (qx > qy) { deep = r - qx; nx = 1; ny = 0; }
          else { deep = r - qy; nx = 0; ny = 1; }
          if (x < 0) nx = -nx;
          if (y < 0) ny = -ny;
          var s = 0;
          if (deep >= 0 && deep < b) {
            var f = Math.max(0, deep / b * STEPS - 0.5), f0 = Math.floor(f);
            s = (p.at[f0] + (p.at[Math.min(STEPS, f0 + 1)] - p.at[f0]) * (f - f0)) / p.most;
          }
          var o = (j * W + i) * 4;
          d[o] = Math.round(127.5 - nx * s * 127.5);
          d[o + 1] = Math.round(127.5 - ny * s * 127.5);
          d[o + 2] = 128;
          d[o + 3] = 255;
        }
      }
      cx.putImageData(im, 0, 0);
      return { href: c.toDataURL('image/png'), x: x0, y: y0, width: n, height: m };
    }

    if (whole) return { parts: [part(0, 0, w, h)], reach: p.most * 2 };

    /* The sides first, each a px into the corners at its ends, and the
       corners over them: no seam shows where two parts meet. */
    var parts = [], line = 2 / fine, side;
    if (w > e * 2) {
      [0, h - e].forEach(function (y0) {
        side = part(w / 2 - line / 2, y0, line, e);
        side.x = e - 1; side.width = w - e * 2 + 2;
        parts.push(side);
      });
    }
    if (h > e * 2) {
      [0, w - e].forEach(function (x0) {
        side = part(x0, h / 2 - line / 2, e, line);
        side.y = e - 1; side.height = h - e * 2 + 2;
        parts.push(side);
      });
    }
    parts.push(part(0, 0, e, e), part(w - e, 0, e, e), part(0, h - e, e, e), part(w - e, h - e, e, e));
    return { parts: parts, reach: p.most * 2 };
  }

  var SVG = 'http://www.w3.org/2000/svg';
  var defs = null, filters = {};

  function node(name, attrs) {
    var n = document.createElementNS(SVG, name);
    for (var a in attrs) n.setAttribute(a, attrs[a]);
    return n;
  }

  /* Each of red, green and blue is bent by itself, by its own amount, and the
     three are put back together. */
  var COLOURS = [
    ['r', 1 - SPLIT, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'],
    ['g', 1, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'],
    ['b', 1 + SPLIT, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0']
  ];
  var RISE_MS = 380;      /* a new lens comes up to strength over this long   */

  /* A lens does not appear at full strength: the bending grows from nothing,
     quickly at first, so that a line behind the rim is seen to turn and not
     to jump. */
  function rise(lens) {
    var t0 = 0;
    requestAnimationFrame(function step(t) {
      if (!lens.node.parentNode) return;
      t0 = t0 || t;
      var k = still.matches ? 1 : Math.max(0, Math.min(1, (t - t0) / RISE_MS)), e = 1 - Math.pow(1 - k, 3);
      lens.bends.forEach(function (bent, i) { bent.setAttribute('scale', lens.reach * lens.by[i] * e); });
      if (k < 1) requestAnimationFrame(step);
    });
  }

  /* One filter for each size of piece; pieces of a size share it. */
  function filterFor(w, h, r) {
    var id = 'lens-' + Math.round(w * 4) + '-' + Math.round(h * 4) + '-' + Math.round(r * 4);
    if (filters[id]) return id;
    if (!defs) {
      var svg = node('svg', { width: 0, height: 0, 'aria-hidden': 'true', focusable: 'false' });
      svg.style.position = 'absolute';
      defs = svg.appendChild(node('defs', {}));
      document.body.appendChild(svg);
    }
    var small = w * h <= SMALL;
    var b = Math.min(r, Math.max(RIM_MIN, Math.min(RIM_MAX, Math.min(w, h) * RIM)));
    var m = chart(w, h, r, b, small ? FINE : 1, small);
    var f = node('filter', { id: id, x: 0, y: 0, width: '100%', height: '100%', 'color-interpolation-filters': 'sRGB' });
    var lens = { node: f, reach: m.reach, bends: [], by: [] };
    /* The map: one picture, or its parts one over the other on the grey of
       no shift. */
    var map = small ? null : node('feMerge', { result: 'map' });
    if (map) {
      f.appendChild(node('feFlood', { 'flood-color': '#808080', result: 'flat' }));
      map.appendChild(node('feMergeNode', { 'in': 'flat' }));
    }
    m.parts.forEach(function (q, i) {
      f.appendChild(node('feImage', { href: q.href, x: q.x, y: q.y, width: q.width, height: q.height, preserveAspectRatio: 'none', result: map ? 'part' + i : 'map' }));
      if (map) map.appendChild(node('feMergeNode', { 'in': 'part' + i }));
    });
    if (map) f.appendChild(map);
    if (small) {
      COLOURS.forEach(function (c) {
        lens.bends.push(f.appendChild(node('feDisplacementMap', { 'in': 'SourceGraphic', in2: 'map', scale: 0, xChannelSelector: 'R', yChannelSelector: 'G', result: c[0] + '-bent' })));
        lens.by.push(c[1]);
        f.appendChild(node('feColorMatrix', { 'in': c[0] + '-bent', type: 'matrix', values: c[2], result: c[0] }));
      });
      f.appendChild(node('feComposite', { 'in': 'r', in2: 'g', operator: 'arithmetic', k1: 0, k2: 1, k3: 1, k4: 0, result: 'rg' }));
      f.appendChild(node('feComposite', { 'in': 'rg', in2: 'b', operator: 'arithmetic', k1: 0, k2: 1, k3: 1, k4: 0 }));
    } else {
      lens.bends.push(f.appendChild(node('feDisplacementMap', { 'in': 'SourceGraphic', in2: 'map', scale: 0, xChannelSelector: 'R', yChannelSelector: 'G' })));
      lens.by.push(1);
    }
    defs.appendChild(f);
    filters[id] = lens;
    rise(lens);
    return id;
  }

  /* While a page transition is drawing the buttons they have no lens: the
     browser would put it on its picture of them, and bend their labels. */
  var arriving = null;

  /* A piece has a lens only over the wall. On a page without one, and on a
     phone, where the wall is not drawn, it stands on the bare page and there
     is nothing behind it to bend. */
  var wall = document.getElementById('bg');
  function walled() { return !!wall && getComputedStyle(wall).display !== 'none'; }

  /* The toggle floats over the page, which passes behind it: it has a lens
     wherever it is. */
  function afloat(el) { return getComputedStyle(el).position === 'fixed'; }

  function fit(el, w, h) {
    var lensed = w && h && !arriving && !opaque.matches && (walled() || afloat(el));
    var r = lensed ? Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2) : 0;
    if (r < RIM_MIN) el.style.removeProperty('--lens');
    else el.style.setProperty('--lens', 'url(#' + filterFor(w, h, r) + ')');
  }

  if (lenses) {
    /* A button's first size has its lens at once. While a piece's size is
       changing (a window being dragged wider) it goes without, and has a new
       one when the size has held for SETTLE ms. A pane waits that long for
       its first one too, while the page around it is still being laid out.
       The filters no piece uses any more are thrown away. */
    var SETTLE = 140, sized = new Map(), waiting = 0;
    var refit = function () {
      waiting = 0;
      els.forEach(function (el) {
        var s = sized.get(el);
        if (s) fit(el, s[0], s[1]);
      });
      var used = els.map(function (el) { return el.style.getPropertyValue('--lens'); }).join(' ');
      Object.keys(filters).forEach(function (id) {
        if (used.indexOf('#' + id + ')') < 0) { defs.removeChild(filters[id].node); delete filters[id]; }
      });
    };
    var sizes = new ResizeObserver(function (entries) {
      var changed = false;
      entries.forEach(function (e) {
        var box = e.borderBoxSize && e.borderBoxSize[0], el = e.target;
        var w = box ? box.inlineSize : el.offsetWidth, h = box ? box.blockSize : el.offsetHeight, was = sized.get(el);
        sized.set(el, [w, h]);
        if (!was && buttons.indexOf(el) >= 0) fit(el, w, h);
        else if (!was || was[0] !== w || was[1] !== h) { el.style.removeProperty('--lens'); changed = true; }
      });
      if (changed) { clearTimeout(waiting); waiting = setTimeout(refit, SETTLE); }
    });
    els.forEach(function (el) { sizes.observe(el, { box: 'border-box' }); });
    if (opaque.addEventListener) opaque.addEventListener('change', refit);

    /* The wall comes and goes with the width of the window. */
    var hadWall = walled();
    window.addEventListener('resize', function () {
      if (walled() === hadWall) return;
      hadWall = !hadWall;
      clearTimeout(waiting);
      waiting = setTimeout(refit, SETTLE);
    }, { passive: true });

    /* The transition that brings the page in: the one under way when this
       script starts (kept by the script in _includes/head.html), or one that
       starts later, when the page comes back from the back-forward cache. */
    var arrive = function (transition) {
      if (!transition || !transition.finished) return;
      arriving = transition;
      refit();
      var over = function () { if (arriving === transition) { arriving = null; refit(); } };
      transition.finished.then(over, over);
    };
    window.addEventListener('pagereveal', function (e) { arrive(e.viewTransition); });
    arrive(window.__arrival);
  }

  /* --- the light ----------------------------------------------------------
   * At rest the light is above and to the left (LIGHT). A pointer over a
   * piece brings it to where the pointer is, by PULL for a pointer at the
   * rim. Each corner of the rim catches the light that comes its way, and FAR
   * of the light that comes from the opposite way, which reaches it through
   * the glass. The stylesheet holds the numbers for a piece at rest.
   */
  var LIGHT = [-0.5, -0.87], PULL = 2.2, FAR = 0.3;
  var EASE = 90;          /* ms for the light to come most of the way        */
  var CORNERS = [['--lit-tl', -1, -1], ['--lit-tr', 1, -1], ['--lit-bl', -1, 1], ['--lit-br', 1, 1]];

  /* What each corner catches, with the pointer at (u, v): each from -1 to 1
     across the piece, 0 at its middle. */
  function catches(u, v) {
    var x = LIGHT[0] + u * PULL, y = LIGHT[1] + v * PULL, l = Math.sqrt(x * x + y * y) || 1;
    return CORNERS.map(function (c) {
      var facing = (x * c[1] + y * c[2]) / l * Math.SQRT1_2;
      return facing > 0 ? facing : -facing * FAR;
    });
  }

  var REST = catches(0, 0);
  var lit = [], ticking = false, last = 0;

  function aim(el, x, y) {
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var e = null;
    for (var i = 0; i < lit.length; i++) if (lit[i].el === el) e = lit[i];
    if (!e) lit.push(e = { el: el, now: REST.slice() });
    e.to = catches(Math.max(-1, Math.min(1, (x - r.left) / r.width * 2 - 1)), Math.max(-1, Math.min(1, (y - r.top) / r.height * 2 - 1)));
    e.over = true;
    wake();
  }

  function release(el) {
    lit.forEach(function (e) {
      if (e.el === el) { e.to = REST; e.over = false; }
    });
    wake();
  }

  function wake() {
    if (ticking || !lit.length) return;
    ticking = true;
    last = 0;
    requestAnimationFrame(tick);
  }

  function tick(t) {
    var k = 1 - Math.exp(-(last ? Math.min(50, t - last) : 16) / EASE);
    last = t;
    ticking = false;
    for (var i = lit.length - 1; i >= 0; i--) {
      var e = lit[i], off = 0, s;
      for (s = 0; s < 4; s++) {
        e.now[s] += (e.to[s] - e.now[s]) * k;
        off = Math.max(off, Math.abs(e.to[s] - e.now[s]));
      }
      if (off >= 0.004) ticking = true;
      else if (!e.over) {
        /* Back at rest: the stylesheet's numbers again. */
        for (s = 0; s < 4; s++) e.el.style.removeProperty(CORNERS[s][0]);
        lit.splice(i, 1);
        continue;
      }
      for (s = 0; s < 4; s++) e.el.style.setProperty(CORNERS[s][0], e.now[s].toFixed(3));
    }
    if (ticking) requestAnimationFrame(tick);
  }

  /* --- the touch ----------------------------------------------------------
   * Where the press landed, in the button's own box, and how far the light
   * has to spread from there to fill it.
   */
  function press(el, x, y) {
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var w = el.clientWidth, h = el.clientHeight;
    var px = (x - r.left) / r.width * el.offsetWidth - el.clientLeft;
    var py = (y - r.top) / r.height * el.offsetHeight - el.clientTop;
    var far = Math.sqrt(Math.pow(Math.max(px, w - px), 2) + Math.pow(Math.max(py, h - py), 2));
    el.style.setProperty('--px', px.toFixed(1) + 'px');
    el.style.setProperty('--py', py.toFixed(1) + 'px');
    el.style.setProperty('--reach', Math.round(far * 1.25) + 'px');
  }

  els.forEach(function (el) {
    var button = buttons.indexOf(el) >= 0;
    el.addEventListener('pointerdown', function (e) {
      if (button) press(el, e.clientX, e.clientY);
      /* A pane's rim follows a mouse. Under a finger only a button answers:
         a finger put down on a card or on the news is nearly always the
         start of a scroll, and lighting the rim then draws the whole pane
         again at every frame while the page is moving under the finger. */
      if (!still.matches && (button || e.pointerType === 'mouse')) aim(el, e.clientX, e.clientY);
    }, { passive: true });
    el.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse' && !still.matches) aim(el, e.clientX, e.clientY);
    }, { passive: true });
    el.addEventListener('pointerleave', function () { release(el); }, { passive: true });
    el.addEventListener('pointercancel', function () { release(el); }, { passive: true });
    el.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') release(el); }, { passive: true });
  });

  /* A page brought back from the back-forward cache is as it was left: under
     a press that never ended. */
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) els.forEach(release);
  });
})();
