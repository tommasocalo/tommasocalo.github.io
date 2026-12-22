/* The home page's row of featured papers, on a phone.
 *
 * Up to 599px the papers after the first stand side by side in one row that is
 * swiped (_sass/_cover.scss). The two arrows under the row do what a swipe
 * does, one paper at a time, and the points between them (_includes/js/pager.js)
 * say which paper the row is at. Either way works at any time: an arrow scrolls
 * the row, and the points follow the row however it was moved.
 *
 * Wider than that the papers are a grid and the stylesheet keeps the arrows
 * out of sight. With this file absent the row is swiped as before.
 */
(function () {
  'use strict';

  var row = document.querySelector('.cover-row');
  var pager = document.querySelector('.cover-pager .pager');
  if (!row || !pager) return;

  var cards = Array.prototype.slice.call(row.children);
  var btns = Array.prototype.slice.call(pager.querySelectorAll('.pager__btn'));
  var pos = pager.querySelector('.pager__pos');
  // The last stop of the row is the way to the full list, not a paper.
  var papers = cards.filter(function (c) { return !c.classList.contains('cover--more'); }).length;
  if (papers < 2) return;

  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var stops = [];       // where the row rests, one for each card
  var at = -1;          // the stop the row is at
  var bound = null;     // the stop an arrow has sent the row to, on its way there
  var width = 0;

  // Where the row rests with each card in turn at its start: the card's left
  // edge, less the margin the row keeps before it, and never past the end.
  // The last paper is seen from the end already, with the way to the full
  // list beside it: a stop of its own just before that would be a press of an
  // arrow with next to nothing to show for it.
  function measure() {
    width = window.innerWidth;
    var max = row.scrollWidth - row.clientWidth;
    stops = [];
    if (max > 1) {
      var box = row.getBoundingClientRect(), near = cards[0].offsetWidth / 3;
      var lead = parseFloat(getComputedStyle(row).scrollPaddingLeft) || 0;
      cards.forEach(function (c) {
        var x = Math.min(max, Math.max(0, c.getBoundingClientRect().left - box.left + row.scrollLeft - lead));
        if (stops.length && x - stops[stops.length - 1] < near) stops.pop();
        stops.push(x);
      });
    }
    // The arrows are there only where the row is one that is swiped (the
    // stylesheet shows them up to 599px, where it is).
    pager.hidden = stops.length < 2;
    at = -1;
    paint();
  }

  function nearest() {
    var x = row.scrollLeft, best = 0, far = Infinity;
    for (var i = 0; i < stops.length; i++) {
      var d = Math.abs(stops[i] - x);
      if (d < far) { far = d; best = i; }
    }
    return best;
  }

  // The place and the arrows, for the stop the row is at or is on its way to.
  function paint() {
    if (stops.length < 2) return;
    var i = bound === null ? nearest() : bound;
    if (i === at) return;
    at = i;
    btns.forEach(function (b) {
      b.disabled = parseInt(b.getAttribute('data-dir'), 10) > 0 ? i >= stops.length - 1 : i <= 0;
    });
    if (pos) pos.textContent = Math.min(i + 1, papers) + ' of ' + papers;
    point(Math.min(i, papers - 1));
  }

  // The row goes to a stop, and the place says so at once.
  function to(i) {
    if (stops.length < 2) return;
    bound = Math.min(stops.length - 1, Math.max(0, i));
    paint();
    row.scrollTo({ left: stops[bound], behavior: still.matches ? 'auto' : 'smooth' });
  }

  // An arrow: the next stop. A second press on the way counts from where the
  // row is going.
  function go(dir) { to((bound === null ? nearest() : bound) + dir); }

  var point = window.__points(pager, to);

  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      go(parseInt(b.getAttribute('data-dir'), 10));
      // iOS keeps :focus on a tapped button, and its look with it.
      b.blur();
    });
  });

  // The row has come to rest, or a finger has taken it: the place is the
  // row's own again.
  function settle() {
    bound = null;
    paint();
  }

  var queued = false, rest = 0;
  row.addEventListener('scroll', function () {
    if (!queued) {
      queued = true;
      requestAnimationFrame(function () { queued = false; paint(); });
    }
    window.clearTimeout(rest);
    rest = window.setTimeout(settle, 160);
  }, { passive: true });
  row.addEventListener('touchstart', settle, { passive: true });

  // Only a change of width moves the stops; a phone's toolbars coming and
  // going change the height all the time.
  window.addEventListener('resize', function () { if (window.innerWidth !== width) measure(); });
  window.addEventListener('load', measure);
  measure();
})();
