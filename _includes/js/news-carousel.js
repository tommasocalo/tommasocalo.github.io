/* Latest news: the deck on the home page.
 *
 * The home page shows the latest entries one at a time, on a pile of panes:
 * the top one can be read, and the lower edges of the next two show under
 * it. Winding the wheel over the deck does not scroll the page: it brings the
 * next entry to the top. The arrows over the deck and the arrow keys do the
 * same. At either end the gesture is handed back to the page, so the deck is
 * never a trap. On a wide screen a rail beside the deck has the date of every
 * entry and a mark on the one on top: a date brings its entry up.
 *
 * On a phone there is no deck: the entries are a row that is swiped, which is
 * the stylesheet's and the browser's, and this script keeps out of it.
 *
 * This is deliberately NOT the same thing as hijacking a long list. The deck
 * is small and bounded, all the news are on a page of their own, and the cost
 * of the mechanic therefore does not grow as the archive does.
 *
 * The script says where each entry is in the pile and no more: --pile on an
 * entry is its place from the top (0, 1, 2 and so on), .is-offstage is on
 * every entry but the top one and .is-past on those that have left. What
 * that looks like is the stylesheet's (_sass/_news.scss, "The deck").
 *
 * The page arrives with the pile already laid out, the latest entry on top,
 * and with the arrows and the rail at that entry (_includes/news-list.html):
 * this script takes them over as it finds them, so nothing on the page moves
 * when it starts.
 *
 * Progressive enhancement: with this file absent, blocked or erroring, the
 * home page shows the latest entry on its pile (the arrows and the rail are
 * drawn all the same, since the page cannot know that this file will fail,
 * and do nothing); without scripts at all, the latest entry alone. The title
 * of the section leads to all the news.
 */
(function () {
  'use strict';

  var root = document.querySelector('.news--home');
  var frame = root && root.querySelector('.news-carousel.is-deck');
  var list = frame && frame.querySelector('.news-timeline');
  if (!list) return;

  var items = Array.prototype.slice.call(list.children);
  if (items.length < 2) return;                   // nothing to wind through

  var wide = matchMedia('(min-width: 600px)');     // there is a deck
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // `any-hover`/`any-pointer` rather than `hover`/`pointer`: the plain queries
  // describe the *primary* input, so a laptop with a touchscreen (or a tablet
  // with a trackpad attached) reports coarse and loses the wheel even though a
  // mouse is right there. `any-*` asks whether ANY available input is fine.
  // (In devtools, switching from a device preset back to a desktop size leaves
  //  touch emulation on, so the page still reports coarse. That is the emulator
  //  telling the truth about what it is emulating, not a bug on this side.)
  var coarse = matchMedia('not ((any-hover: hover) and (any-pointer: fine))');

  // --- physics ------------------------------------------------------------
  // Only the powered phase of a gesture accumulates; the inertia tail after a
  // flick is discarded. That is what makes one hard flick advance exactly one
  // entry instead of six.
  var THRESHOLD = 100;      // accumulator units for one step
  var MAX_PULL = 26;        // px the pile can be dragged before it commits
  var STIFFNESS = 62;       // saturation: the last push moves almost nothing
  var PAD_GAIN = 0.30;      // trackpad: ~333px of travel per entry
  var WHEEL_UNIT = 42;      // mouse: ~2.4 notches per entry
  var HOLD = 260;           // ms of static friction before the pile springs
                            // back
  var DECAY = 170;
  var GESTURE_GAP = 140;    // silence longer than this ends the gesture
  var PATIENCE = 1500;      // a wheel turned slowly makes a gesture of each
                            // notch: across a silence no longer than this
                            // they still add up, or it would lean the pile
                            // for ever and never wind it
  var COMMIT_LOCK = 240;    // min ms between commits
  var DUR = 380;            // step animation

  var index = 0;            // the entry on top of the pile
  var endHolds = 0;         // boundary gestures already absorbed
  var acc = 0;              // accumulated effort toward the next step
  var pull = 0;             // current rubber-band displacement, px
  var owned = false;        // this gesture belongs to the deck
  var landed = false;       // this gesture has brought the deck to an end
  var sideways = false;     // this gesture is one to the side
  var beats = 0;            // how many events this gesture has had
  var lastEvent = 0, lastCommit = 0, decayTimer = 0, raf = 0;
  var animating = false;

  function last() { return items.length - 1; }

  // The whole pile leans against the wheel, by `pull`, before it gives.
  function lean(withTransition) {
    list.style.transition = withTransition
      ? 'transform ' + DUR + 'ms cubic-bezier(0.22, 0.61, 0.36, 1)'
      : 'none';
    list.style.transform = pull ? 'translate3d(0,' + (-pull) + 'px,0)' : '';
    // The wall behind the page draws round each pane of glass (bg.js): it is
    // told that the panes are moving, and for how long.
    if (window.__bgPoke) window.__bgPoke(withTransition ? DUR + 80 : 0);
  }

  // Each entry's place in the pile.
  function place() {
    items.forEach(function (el, i) {
      var top = i === index;
      el.style.setProperty('--pile', i - index);
      el.classList.toggle('is-past', i < index);
      el.classList.toggle('is-offstage', !top);
      // Only the top entry's links are in the tab order, so a keyboard user
      // is never sent to a link they cannot see.
      el.querySelectorAll('a').forEach(function (a) {
        if (top) a.removeAttribute('tabindex');
        else a.setAttribute('tabindex', '-1');
      });
    });
  }

  function render(withTransition) {
    place();
    lean(withTransition);
  }

  function step(dir) {
    var next = Math.min(last(), Math.max(0, index + dir));
    if (next === index) return false;
    index = next;
    endHolds = 0;
    acc = 0; pull = 0;
    animating = true;
    landed = index === 0 || index >= last();
    render(true);
    paint();
    window.setTimeout(function () { animating = false; }, DUR);
    lastCommit = performance.now();
    return true;
  }

  // --- the arrows ---------------------------------------------------------
  var pager = root.querySelector('.pager');
  var pagerBtns = pager ? Array.prototype.slice.call(pager.querySelectorAll('.pager__btn')) : [];
  var pagerPos = pager ? pager.querySelector('.pager__pos') : null;

  function paintPager() {
    if (!pager) return;
    pagerBtns.forEach(function (b) {
      var dir = parseInt(b.getAttribute('data-dir'), 10);
      b.disabled = dir > 0 ? index >= last() : index <= 0;
    });
    if (pagerPos) pagerPos.textContent = (index + 1) + ' of ' + items.length;
  }

  // --- the rail -----------------------------------------------------------
  // The timeline beside the deck on a wide screen (_sass/_news.scss, "The
  // rail"): a row for each entry, in the deck's order, and the mark. Where
  // the mark stands is the stylesheet's, from --at on it.
  var rail = root.querySelector('.news-rail');
  var railRows = rail ? Array.prototype.slice.call(rail.querySelectorAll('.news-rail__row')) : [];
  var railMark = rail ? rail.querySelector('.news-rail__mark') : null;
  if (railRows.length !== items.length) railRows = [];   // not this deck's rail
  var railAt = 0;           // the row the page arrived with as the current one

  function paintRail() {
    if (!railRows.length || railAt === index) return;
    railAt = index;
    railRows.forEach(function (row, i) {
      if (i === index) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
      // One stop for the Tab key: the row of the entry on top.
      row.tabIndex = i === index ? 0 : -1;
    });
    if (railMark) railMark.style.setProperty('--at', index);
  }

  // Where the deck is, said wherever it is shown.
  function paint() {
    paintPager();
    paintRail();
  }

  // Walking away from the frame forgives the boundary count.
  frame.addEventListener('pointerleave', function () { endHolds = 0; });

  pagerBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      step(parseInt(b.getAttribute('data-dir'), 10));
      // iOS keeps :focus (and with it, sticky styling) on the button after a
      // tap; releasing it keeps the arrow in its resting look.
      b.blur();
    });
  });

  // --- rubber band --------------------------------------------------------
  // Saturating, so the first push moves a lot and the last moves almost
  // nothing. That asymmetry is what reads as resistance rather than as lag.
  function pullFor(a) {
    return MAX_PULL * Math.tanh(Math.abs(a) / STIFFNESS) * (a < 0 ? -1 : 1);
  }

  // Stop any spring-back that is currently running.
  function halt() {
    window.clearTimeout(decayTimer);
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  function relax() {
    halt();
    decayTimer = window.setTimeout(function () {
      // Only the pile goes back. What was pushed so far is kept, for a notch
      // that may still come (PATIENCE).
      var t0 = performance.now(), a0 = acc;
      (function decay() {
        var a = a0 * Math.exp(-(performance.now() - t0) / DECAY);
        pull = pullFor(a);
        lean(false);
        if (Math.abs(a) > 1) raf = requestAnimationFrame(decay);
        else { pull = 0; lean(true); }
      })();
    }, HOLD);
  }

  // --- input --------------------------------------------------------------
  function onWheel(e) {
    if (reduced.matches || coarseNow()) return;
    if (e.ctrlKey) return;                       // pinch-zoom is not ours
    // The unit first: only a page that asks for it before the distance is
    // told by Firefox that it is a mouse's wheel, which it counts in lines.
    var unit = e.deltaMode, dx = e.deltaX, dy = e.deltaY;
    var now = performance.now(), idle = now - lastEvent, fresh = idle > GESTURE_GAP;
    lastEvent = now;
    if (fresh) {                                 // a new gesture starts unclaimed
      if (beats > 2 || idle > PATIENCE) acc = 0;
      beats = 0; owned = false; landed = false;
      sideways = Math.abs(dx) > Math.abs(dy) * 1.5 && (!dy || Math.abs(dx) > 3);
    }
    beats++;
    // A gesture to the side is the browser's, which goes back and forward
    // with it. Which of the two a gesture is, is decided by how it starts: the
    // browser too asks only then whether the page wants it for itself. (A
    // finger on its way down may start a px or two to the side: not one of
    // those.) One it has begun to scroll the page with is left to it.
    if (sideways || !e.cancelable) return;
    if (!dy) { e.preventDefault(); return; }
    if (unit === 1) dy *= 16;
    else if (unit === 2) dy *= frame.clientHeight;
    // A mouse's wheel comes in large single steps, a trackpad as a fast
    // stream of small ones. Gains differ so that both need roughly the same
    // real effort.
    var isWheel = unit === 1 || (Math.abs(dy) >= 100 && dy % 1 === 0);

    var dir = dy > 0 ? 1 : -1;

    if ((dir > 0 && index >= last()) || (dir < 0 && index === 0)) {
      // At an end. Three stages: (1) the tail of the gesture that wound the
      // deck here is swallowed; (2) the FIRST fresh push against the
      // boundary is held: the pile leans on its rubber band and springs
      // back, saying "end of the record"; (3) only an insistent second push
      // releases the page. Deliberate exit, never an accidental one.
      if (fresh) {
        if (endHolds >= 1) { endHolds = 0; return; }   // insisted: the page may go
        endHolds++;
        owned = true;
      }
      if (!owned) return;
      e.preventDefault();
      // (1), and a push that comes while the last step is still on its way:
      // leaning the pile now would cut that step short, and it would jump
      // to its place.
      if (landed || animating) return;
      halt();
      acc += (isWheel ? dir * WHEEL_UNIT : dy * PAD_GAIN) * 0.45;
      acc = Math.max(-90, Math.min(90, acc));
      pull = pullFor(acc);
      lean(false);
      relax();
      return;
    }

    e.preventDefault();
    owned = true;
    halt();

    acc += isWheel ? dir * WHEEL_UNIT : dy * PAD_GAIN;

    // Effort spent while a step is still animating still counts. Dropping it
    // made sustained scrolling feel like it was ignoring you, and made the
    // real cost of winding through the deck ~380ms per entry rather than
    // whatever you were actually pushing.
    if (animating) return;

    if (Math.abs(acc) >= THRESHOLD && now - lastCommit > COMMIT_LOCK) {
      step(acc > 0 ? 1 : -1);
      return;
    }
    pull = pullFor(acc);
    lean(false);
    relax();
  }

  // Straight to an entry: a step of as many places as it is away.
  function to(i) { step(i - index); }

  // A date on the rail brings its entry to the top. From the row that has
  // the focus, the arrow keys go along the rail, and the focus with them.
  railRows.forEach(function (row, i) {
    row.addEventListener('click', function () { to(i); });
  });
  if (railRows.length) {
    rail.addEventListener('keydown', function (e) {
      var i = e.key === 'ArrowDown' ? index + 1 : e.key === 'ArrowUp' ? index - 1
        : e.key === 'Home' ? 0 : e.key === 'End' ? last() : -1;
      if (i < 0 || i > last()) return;
      e.preventDefault();
      to(i);
      railRows[i].focus();
    });
  }

  function onKey(e) {
    if (!live || e.target !== frame) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown') { if (step(1)) e.preventDefault(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') { if (step(-1)) e.preventDefault(); }
    else if (e.key === 'Home') { to(0); e.preventDefault(); }
    else if (e.key === 'End') { to(last()); e.preventDefault(); }
  }

  // --- setup --------------------------------------------------------------
  var live = false, wheelBound = false, bound = false;

  // The deck is always worked with its arrows and the keys. With a wheel to
  // lean against, and for a visitor who has not asked for less motion, it is
  // wound with the wheel too.
  function enable(wheel) {
    // Asked again with nothing to change (a tablet's toolbars coming and
    // going resize the window all the time): the deck is left alone.
    if (live && wheel === wheelBound) return;
    live = true;
    frame.classList.add('is-live');
    frame.setAttribute('tabindex', '0');
    frame.setAttribute('role', 'group');
    frame.setAttribute('aria-label', 'Latest news, ' + items.length + ' entries.');
    listen(wheel);
    render(false);
    paint();
    // Once: sync() runs on every resize, and a handler added on each run
    // would answer a key once for each.
    if (bound) return;
    bound = true;
    frame.addEventListener('keydown', onKey);
    // Bringing an entry under the top one into focus by any other route puts
    // it on top.
    frame.addEventListener('focusin', function (e) {
      var i = items.indexOf(e.target.closest('.news-timeline__item'));
      if (live && i >= 0) to(i);
    });
  }

  function listen(wheel) {
    if (wheel === wheelBound) return;
    wheelBound = wheel;
    if (wheel) frame.addEventListener('wheel', onWheel, { passive: false });
    else frame.removeEventListener('wheel', onWheel, { passive: false });
  }

  // The window has become a phone's: every entry can be read, and its links
  // reached. Where the deck was is kept, for when there is one again.
  function disable() {
    if (!live) return;
    live = false;
    halt();
    listen(false);
    acc = 0; pull = 0;
    list.style.transition = list.style.transform = '';
    frame.classList.remove('is-live');
    ['tabindex', 'role', 'aria-label'].forEach(function (name) { frame.removeAttribute(name); });
    list.querySelectorAll('a').forEach(function (a) { a.removeAttribute('tabindex'); });
  }

  /* The media query lies after DevTools' device toolbar closes: Chromium
     keeps reporting a coarse pointer until the page reloads, and the wheel
     would stay off after a resize from desktop to mobile and back. Actual input events are
     evidence the query cannot fake: a real mouse move (with no recent touch)
     proves a fine pointer, a touchstart proves the opposite, and the freshest
     evidence outranks the query. */
  var inputMode = null, lastTouchT = 0;
  window.addEventListener('touchstart', function () {
    lastTouchT = Date.now();
    if (inputMode !== 'coarse') { inputMode = 'coarse'; sync(); }
  }, { passive: true });
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse' && Date.now() - lastTouchT > 800 && inputMode !== 'fine') {
      inputMode = 'fine'; sync();
    }
  }, { passive: true });

  function coarseNow() {
    return inputMode ? inputMode === 'coarse' : coarse.matches;
  }

  function sync() {
    if (wide.matches) enable(!reduced.matches && !coarseNow());
    else disable();
  }

  // The whole decision is taken again on resize: the media queries' `change`
  // events do not always fire under devtools emulation.
  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(sync, 150);
  });

  [wide, reduced, coarse].forEach(function (query) { if (query.addEventListener) query.addEventListener('change', sync); });
  sync();
})();
