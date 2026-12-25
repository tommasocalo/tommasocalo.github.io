---
layout: script
---
/* The glass of the site: what its stylesheet (_sass/_glass.scss) cannot do by
 * itself. The pieces are the buttons (the home page's three, the round social
 * buttons, the floating theme toggle), the panes (the home page's cards and
 * its deck of news, the bar at the foot of every page) and the bar at the top.
 *
 *  - The light. Under a pointer the rim is lit from where the pointer is.
 *  - The touch. A press lights a button from the point that was touched.
 *
 * What is behind a piece bends at its rim: that is the wall's doing, which is
 * what is behind it (drawGlass, in bg.js).
 */
(function () {
  'use strict';

  function all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  var buttons = all('#everything-else > a, .social-link, .theme-toggle--float');
  var panes = all('.cover, .news--home .news-timeline__item, .footer-links');
  /* The bar's capsule, which is an element behind its links. */
  var bars = all('.site-nav__bg');
  var els = buttons.concat(panes, bars);
  if (!els.length) return;

  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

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
   * has to spread from there to fill it. The button gives, and springs back
   * when it is let go of (SPRING ms): the wall is told, for its lines to go on
   * bending at the rim where the rim is.
   */
  var SPRING = 520;
  function sprung() { if (window.__bgPoke) window.__bgPoke(SPRING); }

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
    /* What stands on the bar is in front of its capsule: the whole bar is
       listened to. */
    var on = bars.indexOf(el) >= 0 ? el.parentNode : el;
    on.addEventListener('pointerdown', function (e) {
      if (button) { press(el, e.clientX, e.clientY); sprung(); }
      /* A pane's rim follows a mouse. Under a finger only a button answers:
         a finger put down on a card or on the news is nearly always the
         start of a scroll, and lighting the rim then draws the whole pane
         again at every frame while the page is moving under the finger. */
      if (!still.matches && (button || e.pointerType === 'mouse')) aim(el, e.clientX, e.clientY);
    }, { passive: true });
    on.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse' && !still.matches) aim(el, e.clientX, e.clientY);
    }, { passive: true });
    on.addEventListener('pointerleave', function () { release(el); }, { passive: true });
    on.addEventListener('pointercancel', function () { release(el); }, { passive: true });
    on.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') release(el); if (button) sprung(); }, { passive: true });
  });

  /* A page brought back from the back-forward cache is as it was left: under
     a press that never ended. */
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) els.forEach(release);
  });
})();
