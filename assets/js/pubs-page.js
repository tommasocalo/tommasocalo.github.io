---
layout: script
---
/* The Publications page: which of the papers are shown.
 *
 * The chips over the list keep the papers of one kind, those with the site's
 * author as their first, or both; All is all of them again, whatever was
 * chosen, and so is a chip pressed twice. The number on a chip is how many
 * papers it leaves, with what is chosen beside it. The choice is part of the
 * page's address (?kind=journal&author=first), so a page loaded again or gone
 * back to has it still, from its first frame, and a list can be sent as a
 * link.
 *
 * Without this file the whole list is there and the chips are not
 * (_sass/_pubs.scss).
 */
(function () {
  'use strict';

  var bar = document.querySelector('.pub-filters');
  if (!bar) return;
  function all(sel, from) { return Array.prototype.slice.call((from || document).querySelectorAll(sel)); }

  var chips = all('[data-kind]', bar), own = bar.querySelector('[data-own]'), said = bar.querySelector('[role="status"]');
  var years = all('.pub-year').map(function (el) { return { el: el, rows: all('.pub', el), count: el.querySelector('.pub-year__n') }; });
  var kind = '', first = false;

  function fits(row, of, own) { return (!of || row.getAttribute('data-kind') === of) && (!own || row.hasAttribute('data-own')); }
  /* How many papers that leaves: the theses are not counted. */
  function left(of, own) {
    return years.reduce(function (n, year) { return n + (year.count ? year.rows.filter(function (row) { return fits(row, of, own); }).length : 0); }, 0);
  }
  function mark(chip, on, n) {
    chip.setAttribute('aria-pressed', String(on));
    chip.querySelector('span').textContent = n;
  }

  function show() {
    years.forEach(function (year) {
      var n = 0;
      year.rows.forEach(function (row) {
        row.hidden = !fits(row, kind, first);
        if (!row.hidden) n++;
      });
      year.el.hidden = !n;
      if (year.count) year.count.textContent = n + (n === 1 ? ' paper' : ' papers');
    });
    chips.forEach(function (chip) {
      var of = chip.getAttribute('data-kind');
      if (of) mark(chip, of === kind, left(of, first)); else mark(chip, !kind && !first, left('', false));
    });
    mark(own, first, left(kind, true));
    return left(kind, first);
  }

  /* On a phone the chips are one line that is swiped (_sass/_pubs.scss): the
     one in use is brought onto the screen, with a little of the next. */
  function reach(chip, how) {
    var line = bar.getBoundingClientRect(), box = chip.getBoundingClientRect(), by = 0;
    if (box.left - 40 < line.left) by = box.left - 40 - line.left;
    else if (box.right + 40 > line.right) by = box.right + 40 - line.right;
    if (by && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: bar.scrollLeft + by, behavior: how });
  }

  function pick(chip) {
    var papers = show();
    reach(chip, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
    said.textContent = papers + (papers === 1 ? ' paper' : ' papers');
    /* What comes up from further down the list is there at once: it is not
       being scrolled to (site.js). */
    all('.pub').forEach(function (row) { row.classList.add('is-shown', 'is-settled'); });
    var q = [];
    if (kind) q.push('kind=' + kind);
    if (first) q.push('author=first');
    try { history.replaceState(history.state, '', location.pathname + (q.length ? '?' + q.join('&') : '') + location.hash); } catch (e) {}
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var of = chip.getAttribute('data-kind');
      if (!of) first = false;
      kind = of === kind ? '' : of;
      pick(chip);
    });
  });
  own.addEventListener('click', function () { first = !first; pick(own); });

  /* A number that gets shorter leaves its chip as wide as it is, and the ones
     after it where they are. */
  all('span', bar).forEach(function (n) { if (n.parentNode !== bar) n.style.minWidth = n.textContent.length + 'ch'; });

  /* The choice the address comes with. */
  var asked = /[?&]kind=([a-z-]+)/.exec(location.search);
  if (asked && chips.some(function (chip) { return chip.getAttribute('data-kind') === asked[1]; })) kind = asked[1];
  first = /[?&]author=first(&|$)/.test(location.search);
  if (kind || first) {
    show();
    reach(bar.querySelector('[aria-pressed="true"]'), 'auto');
  }
}());
