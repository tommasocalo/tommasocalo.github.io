---
layout: script
---
/* The Publications page: which of the papers are shown.
 *
 * The chips over the list keep the papers of one kind, those with the site's
 * author as their first, or both. What is chosen is part of the page's
 * address (?kind=journal&author=first), so a page loaded again or gone back
 * to has it still, from its first frame, and a list can be sent as a link.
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

  function show() {
    var papers = 0;
    years.forEach(function (year) {
      var left = 0;
      year.rows.forEach(function (row) {
        var on = (!kind || row.getAttribute('data-kind') === kind) && (!first || row.hasAttribute('data-own'));
        row.hidden = !on;
        if (on) left++;
      });
      year.el.hidden = !left;
      if (!year.count) return;                      /* the theses are not counted */
      year.count.textContent = left + (left === 1 ? ' paper' : ' papers');
      papers += left;
    });
    chips.forEach(function (chip) { chip.setAttribute('aria-pressed', String(chip.getAttribute('data-kind') === kind)); });
    own.setAttribute('aria-pressed', String(first));
    return papers;
  }

  function pick() {
    var papers = show();
    said.textContent = papers + (papers === 1 ? ' paper' : ' papers');
    /* What comes up from further down the list is there at once: it is not
       being scrolled to (site.js). */
    all('.pub').forEach(function (row) { row.classList.add('is-shown', 'is-settled'); });
    var q = [];
    if (kind) q.push('kind=' + kind);
    if (first) q.push('author=first');
    try { history.replaceState(history.state, '', location.pathname + (q.length ? '?' + q.join('&') : '') + location.hash); } catch (e) {}
  }

  chips.forEach(function (chip) { chip.addEventListener('click', function () { kind = chip.getAttribute('data-kind'); pick(); }); });
  own.addEventListener('click', function () { first = !first; pick(); });

  /* The choice the address comes with. */
  var asked = /[?&]kind=([a-z-]+)/.exec(location.search);
  if (asked && chips.some(function (chip) { return chip.getAttribute('data-kind') === asked[1]; })) kind = asked[1];
  first = /[?&]author=first(&|$)/.test(location.search);
  if (kind || first) show();
}());
