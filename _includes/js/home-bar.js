/* The home page's bar.
 *
 * On the home page the bar is made out of the hero's three buttons. The row
 * stays at the top of the screen once the hero has scrolled past (position:
 * sticky). Going down, that sets the exchange off, and it keeps its own time
 * to the end: the buttons close in on the places of the bar's links while the
 * bar forms around them. Going back up, the bar opens out in step with the
 * page, so that it is the row of buttons again at the moment the row leaves
 * the top of the screen. Either way nothing is left half done when the page
 * stops. The styles are in _sass/_header.scss.
 */
(function () {
  'use strict';

  var nav = document.getElementById('site-nav');
  if (!nav) return;
  var root = document.documentElement;
  var pills, pairs = [], width = 0;
  // The row sticks at scrollY `from`. For `zone` px after that nothing is
  // under it; then the text below starts to pass under it. From `band` px
  // on, a page coming back up has not started to open the bar out.
  var from = 0, zone = 30, band = 96;
  // p is how far along the exchange is, from 0 (buttons) to 1 (bar). held
  // and rush are explained where they are set.
  var p = -1, last = 0, running = false, held = -1, rush = false;
  // The scrolling: which way it last went (dir), the furthest it got that
  // way (turn), its pace in px per ms and when it was last heard. up is
  // where the page started back up, and how far along the exchange was.
  var dir = 1, turn = 0, pace = 0, heard = 0, lastY = 0, up = null;
  // A page loaded again is put back where it was left, by the browser and
  // in its own time, sometimes more than once. Until the visitor does
  // something, or the page has finished loading, a scroll is that
  // (landing): the bar is drawn for the place and no exchange is played.
  // A browser may also not say at once where a page just put back is (the
  // phone's Safari says so a frame or two later): for the first frames of
  // a landing the place the page was left at, if that is known (hint, see
  // _includes/js/start.js), is taken for it.
  var landing = true, hint = window.__left ? window.__left.y : 0, looks = 0;
  // Left to itself an exchange takes FULL ms; pressed by the page it takes
  // `quick` ms at least, which is less where the labels have less far to
  // go. A bar that only fades takes FADE ms. A change of direction counts
  // once it is SLACK px long, and the page counts as stopped PAUSE ms after
  // it last moved. Below CLEAR the buttons show, so nothing may be under
  // the row.
  var FULL = 400, FADE = 160, quick = 140, SLACK = 6, PAUSE = 140, CLEAR = 0.35;

  function part(v) {
    return Math.min(1, Math.max(0, v));
  }

  // How far the labels are from the buttons' places: --t, from 0 (there) to
  // 1 (in the bar), and --q the same eased at both ends.
  function place(el, t) {
    el.style.setProperty('--t', t);
    el.style.setProperty('--q', t * t * (3 - 2 * t));
  }

  // Draws the exchange at v. In order: the buttons set off and dissolve (up
  // to 0.3) while the capsule forms around them (0.05 to 0.35), so the
  // labels always have one or the other behind them, and the text coming
  // up under the row finds the capsule there. A link is exactly on top of
  // its button and is fully there by 0.15, before the button's own label
  // has gone, so the word never dims on the way. The labels are in their
  // places on the bar by 0.75, and the portrait, the name and the toggle
  // come in after that, in the room the links have left.
  function show(v) {
    p = v;
    // A page going up fast takes the row away from the top of the screen
    // with the bar still whole. The two can no longer meet. From there
    // (held, the point the exchange had reached) nothing travels: the
    // bar fades where it stands while the buttons come up where they are.
    if (v === 0 || v === 1 || (held >= 0 && v >= held)) held = -1;
    var t = held < 0 ? v : held, left = held < 0 ? 1 : v / held;
    place(nav, part(t / 0.75));
    nav.style.setProperty('--o-bg', part((t - 0.05) / 0.3) * left);
    nav.style.setProperty('--o-link', part(t / 0.15) * left);
    nav.style.setProperty('--o-home', part((t - 0.75) / 0.25) * left);
    place(pills, held < 0 ? part(v / 0.75) : 0);
    // Let go of, the buttons come up as the bar goes, not under it.
    pills.style.setProperty('--o', held < 0 ? part(1 - v / 0.3) : part(1 - left / 0.6));
    // Until they have faded the buttons are the ones in use, then the bar.
    nav.classList.toggle('is-away', v < 0.3);
    nav.classList.toggle('is-out', v === 0);
    pills.classList.toggle('is-docked', v >= 0.3 && held < 0);
    // The background draws under the buttons, and follows them.
    if (window.__bgPoke) window.__bgPoke();
  }

  // With the page at y on its way up, how far along the exchange may still
  // be. It comes down from where the climb began (up) to CLEAR while there
  // is text under the row, and from there to 0 over the stretch where there
  // is none: the bar is the row of buttons when the row leaves.
  function cap(y) {
    if (!up) return 1;
    var clear = from + zone, y0 = Math.min(up.y, from + band);
    if (y >= y0) return up.p;
    if (y0 <= clear) return y0 > from ? up.p * (y - from) / (y0 - from) : 0;
    var mid = Math.min(up.p, CLEAR);
    return y >= clear ? mid + (up.p - mid) * (y - clear) / (y0 - clear) : mid * (y - from) / zone;
  }

  // Whether the exchange has nothing left to do with the page where it is.
  // Above the place where the row sticks it is the buttons. In the clear
  // stretch it is whichever the page was last heading for. Further down it
  // is the bar, which a page on its way up is opening out.
  function settled(now) {
    var d = window.pageYOffset - from;
    if (d <= 0 || (dir < 0 && d < zone)) return p === 0;
    if (dir < 0 && d < band && now - heard < PAUSE) return false;
    return p === 1;
  }

  function wake() {
    if (running || settled(performance.now())) return;
    running = true;
    last = 0;
    requestAnimationFrame(step);
  }

  function where() {
    var y = window.pageYOffset;
    return landing && hint && y < 1 ? hint : y;
  }

  // The bar for the place the page is at, with nothing to watch.
  function land() {
    var y = where();
    dir = 1; turn = lastY = y; pace = 0; up = null; rush = false;
    if (p !== (y > from ? 1 : 0)) show(y > from ? 1 : 0);
  }

  // The landing is over. Should the bar not be the one for the place the
  // page is at (the page was not put back after all), it becomes that.
  function landed() {
    if (!landing) return;
    landing = false;
    turn = lastY = window.pageYOffset;
    wake();
  }

  // While the page is landing its place is looked at before every frame:
  // a browser puts a page back while laying it out, and says so with a
  // scroll event only at the frame after.
  function watch() {
    if (!landing) return;
    if (++looks > 12) hint = 0;
    land();
    requestAnimationFrame(watch);
  }

  // Each scroll: its pace and its direction.
  function hear() {
    var y = window.pageYOffset, now = performance.now(), gap = now - heard;
    if (landing) { heard = now; land(); return; }
    pace = heard && gap > 0 && gap < PAUSE ? (pace + Math.abs(y - lastY) / gap) / 2 : 0;
    if (dir > 0) {
      if (y > turn) turn = y;
      else if (y < turn - SLACK) { dir = -1; turn = y; up = { y: y, p: p }; }
    } else if (y > turn + SLACK) { dir = 1; turn = y; }
    else {
      if (y < turn) turn = y;
      // Up again after a stop: the bar opens out from here.
      if (gap >= PAUSE) up = { y: y, p: p };
    }
    lastY = y;
    heard = now;
    wake();
  }

  function step(now) {
    var dt = last ? Math.min(50, now - last) : 16;
    last = now;
    var y = window.pageYOffset, d = y - from, s = d / zone;
    var climbing = dir < 0 && now - heard < PAUSE;
    var v, was = held, most = dt / quick;
    // A page coming up so fast that the row will have left before the
    // bar could open out: the bar stays whole until then (see show()).
    // If the page slows down in time, the bar opens out from there.
    if (!climbing || d <= 0) rush = false;
    else if (rush) { if (pace * quick < d * 0.6) { rush = false; up = { y: y, p: p }; } }
    else if (up && d < band && p >= 0.75 && p >= up.p && pace * quick > d) rush = true;
    if (d <= 0) {
      // The row is back in its place on the page: buttons, and soon.
      if (held < 0 && p >= 0.3) held = p;
      v = p - dt / (held < 0 ? FULL - (FULL - quick) * part(-s * 2) : FADE);
    } else if (rush) {
      v = p;
    } else if (dir < 0 && d < zone) {
      // Up, with nothing under the row: to the buttons in its own
      // time, and no later than the page.
      v = Math.max(Math.min(p - dt / FULL, climbing ? cap(y) : 1), p - most);
    } else if (climbing && d < band) {
      // Up, with text under the row: as far open as the page has come.
      v = cap(y);
      v = v < p ? Math.max(v, p - most) : Math.min(v, p + most);
    } else {
      // Anything else is the bar, in its own time. A page going down
      // presses it once the text is passing under the row.
      v = p + dt / (dir > 0 ? FULL - (FULL - quick) * part((s - 1) * 2) : FULL);
    }
    v = part(v);
    if (v !== p || held !== was) show(v);
    if (settled(now)) running = false; else requestAnimationFrame(step);
  }

  // Without what this needs, or for a visitor who asked for less motion,
  // the bar simply shows once the buttons are gone.
  function plain() {
    if (!pills || !('IntersectionObserver' in window)) { nav.classList.remove('is-away'); return; }
    // At once for the page as it arrives: an observer reports a frame
    // late. (The place may be the one the page is about to be put at.)
    nav.classList.toggle('is-away', pills.getBoundingClientRect().bottom + window.pageYOffset - where() > 0);
    new IntersectionObserver(function (entries) {
      var e = entries[entries.length - 1];
      nav.classList.toggle('is-away', e.isIntersecting || e.boundingClientRect.top > 0);
    }).observe(pills);
  }

  // Where the row sticks, where the stretch starts and ends, and how far
  // each button is from its link: taken with the bar and the buttons each
  // in their own shape and place.
  function measure() {
    width = window.innerWidth;
    root.classList.add('bar-measuring');
    place(nav, 1);
    place(pills, 0);
    var row = pills.getBoundingClientRect(), bar = nav.getBoundingClientRect();
    var link = pairs[0][0].getBoundingClientRect(), pill = pairs[0][1].getBoundingClientRect();
    var end = pairs[pairs.length - 1][1].getBoundingClientRect();
    // The row sticks where its buttons are level with the bar's links.
    var level = link.top + link.height / 2;
    var top = Math.max(0, level - (pill.top + pill.height / 2 - row.top));
    var k = parseFloat(getComputedStyle(pairs[0][0]).fontSize) / parseFloat(getComputedStyle(pairs[0][1]).fontSize);
    // The row's place in the page as laid out: its box may be on the
    // move just now (a page's blocks come up into place as it arrives).
    for (var y = 0, el = pills; el; el = el.offsetParent) y += el.offsetTop;
    from = y - top;
    // The stretch ends just before what follows the row reaches it, and
    // in any case before the block the row is in lets go of it.
    var next = pills.nextElementSibling;
    var room = pills.parentNode.getBoundingClientRect().bottom - row.bottom - 12;
    zone = Math.max(16, Math.min(90, room, next ? next.getBoundingClientRect().top - pill.bottom - 4 : room));
    band = zone + 72;
    pills.style.setProperty('--stick', top + 'px');
    pills.style.setProperty('--k', k);
    nav.style.setProperty('--k', k);
    // The capsule starts as the outline of the whole row: how far the
    // row, once level with the bar, reaches beyond each of its edges.
    nav.style.setProperty('--et', bar.top - (level - pill.height / 2) + 'px');
    nav.style.setProperty('--er', end.right - bar.right + 'px');
    nav.style.setProperty('--eb', level + pill.height / 2 - bar.bottom + 'px');
    nav.style.setProperty('--el', bar.left - pill.left + 'px');
    // A button and its link are brought together so that their labels
    // meet. Each label keeps its place inside its own box, which the
    // link's is scaled up by 1/k to match; and at some widths one of the
    // two has an icon beside the label where the other has none.
    var far = 0;
    pairs.forEach(function (pair) {
      var l = pair[0].getBoundingClientRect(), b = pair[1].getBoundingClientRect();
      var ll = (pair[0].querySelector('span') || pair[0]).getBoundingClientRect();
      var bl = (pair[1].querySelector('span') || pair[1]).getBoundingClientRect();
      var lc = l.left + l.width / 2, bc = b.left + b.width / 2;
      var dx = lc - bc + (ll.left + ll.width / 2 - lc) / k - (bl.left + bl.width / 2 - bc);
      far = Math.max(far, Math.abs(dx));
      pair[0].style.setProperty('--dx', dx + 'px');
      pair[1].style.setProperty('--dx', dx + 'px');
    });
    // The further the labels go, the longer the quickest exchange.
    quick = Math.max(80, Math.min(300, far * 1.5));
    root.classList.remove('bar-measuring');
    if (p < 0 || landing) {
      // The page as it arrives: no exchange to watch. Above the place
      // where the row sticks it is the buttons, below it the bar.
      turn = lastY = where();
      show(turn > from ? 1 : 0);
    } else {
      show(p);
      wake();
    }
  }

  function start() {
    pills = document.getElementById('everything-else');
    var can = pills && window.CSS && CSS.supports && CSS.supports('translate', '1px') && CSS.supports('position', 'sticky') &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (can) {
      Array.prototype.forEach.call(nav.querySelectorAll('.site-nav__links a'), function (link) {
        var pill = pills.querySelector('a[href="' + link.getAttribute('href') + '"]');
        if (pill) pairs.push([link, pill]);
      });
    }
    if (!can || !pairs.length) { plain(); return; }
    root.classList.add('bar-morph');
    measure();
    window.addEventListener('scroll', hear, { passive: true });
    // The visitor's own doing ends the landing, and so does the end of
    // the load, a moment after it: a browser may place the page then.
    ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (type) {
      window.addEventListener(type, landed, { passive: true, once: true });
    });
    if (document.readyState === 'complete') window.setTimeout(landed, 300);
    else window.addEventListener('load', function () { window.setTimeout(landed, 300); });
    requestAnimationFrame(watch);
    // Only a change of width moves things; a phone's toolbars coming and
    // going change the height all the time.
    window.addEventListener('resize', function () { if (window.innerWidth !== width) measure(); });
    window.addEventListener('load', measure);
    window.addEventListener('pageshow', function (e) { if (e.persisted) measure(); });
  }
  // The page has been read to its end, and is not on the screen yet: a page
  // loaded again half way down has its bar from the first frame.
  start();
})();
