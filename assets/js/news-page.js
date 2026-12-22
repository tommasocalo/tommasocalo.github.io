---
layout: script
---
/* The News page: where the reader is in the list.
 *
 *  - The year being read is marked in the index of years at the top, and the
 *    spine beside the list is filled as far as the reading line has come.
 *  - The round button goes to the oldest entry and, from the end of the page,
 *    back to the latest.
 *  - j and k move the page down and up.
 *
 * All of it is enhancement: the years are plain links and the list is whole
 * without this file. How the entries come into view is in site.js.
 */
(function () {
  'use strict';

  var root = document.querySelector('.news:not(.news--home)');
  var wrap = root && root.querySelector('.news-timeline-wrapper');
  if (!wrap) return;

  var docEl = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var progress = root.querySelector('.news-spine__prog');
  var jump = document.querySelector('.news-jump');
  var years = Array.prototype.slice.call(root.querySelectorAll('.news-years__chip')).map(function (chip) {
    return { chip: chip, section: document.getElementById(chip.getAttribute('href').slice(1)) };
  }).filter(function (y) { return y.section; });

  function pace() { return still.matches ? 'auto' : 'smooth'; }

  /* The line the reader is taken to be at: a little under a third of the way
     down the window. */
  function line() { return Math.min(320, Math.max(130, window.innerHeight * 0.3)); }

  function paint() {
    var y = window.pageYOffset, last = docEl.scrollHeight - window.innerHeight, at = line();

    if (years.length) {
      var now = 0;
      years.forEach(function (year, i) { if (year.section.getBoundingClientRect().top <= at * 0.6) now = i; });
      /* The last years may never reach the line, because the page ends first:
         at the end of a page that scrolls, the last one is it. */
      if (last > 4 && y >= last - 2) now = years.length - 1;
      years.forEach(function (year, i) { year.chip.setAttribute('aria-current', i === now ? 'true' : 'false'); });
    }

    if (progress) {
      var box = wrap.getBoundingClientRect();
      var part = Math.min(1, Math.max(0, (at - box.top) / Math.max(1, box.height)));
      progress.style.transform = 'scaleY(' + part.toFixed(4) + ')';
    }

    if (jump) {
      var near = y > last - 240;
      jump.classList.toggle('is-visible', y > 180);
      jump.dataset.state = near ? 'up' : 'down';
      jump.setAttribute('aria-label', near ? 'Jump to latest' : 'Jump to oldest');
    }
  }

  var queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; paint(); });
  }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);

  if (jump) jump.addEventListener('click', function () {
    window.scrollTo({ top: jump.dataset.state === 'up' ? 0 : docEl.scrollHeight, behavior: pace() });
  });

  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || (e.key !== 'j' && e.key !== 'k')) return;
    if (e.target.closest && e.target.closest('input, textarea, [contenteditable]')) return;
    window.scrollBy({ top: e.key === 'j' ? 240 : -240, behavior: pace() });
  });

  paint();
})();
