/* motion.js: the two bits of motion that need a script. Both are enhancement:
 * if this file never loads, nothing is hidden and every link works.
 * The styles, and the rules the site's motion keeps to, are in
 * _sass/_motion.scss.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. COMING INTO VIEW
   * What is below the fold when the page arrives fades in the first time it
   * is scrolled to. What is already on screen has arrived with the page and
   * is marked as shown at once, before anything is hidden.
   *
   * Not on a page that is loaded again or gone back to (.again, from the
   * script in _includes/head.html). The browser puts such a page back where
   * it was left, and often only after this has run: what is on screen then
   * would have been hidden as below the fold, and would be seen coming in
   * piece by piece. All of that page is there. */
  (function reveal() {
    if (still || !('IntersectionObserver' in window)) return;
    if (root.classList.contains('again')) return;
    var SEL = '.cover, .pub, .paper-section, .feature-title, .feature-text';
    var targets = [].slice.call(document.querySelectorAll(SEL));
    if (!targets.length) return;

    function show(el, delay) {
      if (el.classList.contains('is-shown')) return;
      if (delay) el.style.setProperty('--d', delay + 'ms');
      el.classList.add('is-shown');
      /* The background draws under a card, and comes in with it. */
      if (el.matches('.cover')) window.setTimeout(function () { if (window.__bgPoke) window.__bgPoke(340); }, delay || 0);
      window.setTimeout(function () { el.classList.add('is-settled'); el.style.removeProperty('--d'); }, 340 + (delay || 0));
    }

    var later = [];
    targets.forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('is-shown', 'is-settled');
      else later.push(el);
    });
    root.classList.add('js-reveal');
    if (!later.length) return;

    /* A row that is swiped through sideways (the home page's papers on a
       phone) comes in as one, when the row does: an observer does not see
       past the edge of the row, and its cards would otherwise fade in one by
       one under the finger. */
    var rows = [];
    function rowOf(el) {
      var row = el.parentNode;
      return row && row.scrollWidth > row.clientWidth + 1 && /(auto|scroll)/.test(getComputedStyle(row).overflowX) ? row : null;
    }

    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        var group = rows.indexOf(entry.target) < 0 ? [entry.target] : [].slice.call(entry.target.querySelectorAll(SEL));
        /* Those that come into view together follow one another. */
        group.forEach(function (el) { show(el, Math.min(n++, 3) * 60); });
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });

    later.forEach(function (el) {
      var row = rowOf(el);
      if (!row) io.observe(el);
      else if (rows.indexOf(row) < 0) { rows.push(row); io.observe(row); }
    });

    /* A hash link, find-in-page or a screen reader can land on something the
       observer has not reported yet. Focus inside it shows it. */
    document.addEventListener('focusin', function (e) {
      var el = e.target.closest && e.target.closest(SEL);
      if (el) show(el, 0);
    });
  }());

  /* 2. THE BAR, UNDER A FINGER
   * A touch screen has no hover to answer the finger. The tap moves the mark
   * of the current section to the link at once; the page follows. Going back
   * to this page puts the mark where it belongs. */
  (function pick() {
    var nav = document.getElementById('site-nav');
    if (!nav || !window.matchMedia('(hover: none)').matches) return;
    var links = [].slice.call(nav.querySelectorAll('.site-nav__links a'));
    var own = nav.querySelector('.site-nav__links a.is-current');
    function mark(el) {
      links.forEach(function (a) { a.classList.toggle('is-current', a === el); });
    }
    nav.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('.site-nav__links a');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      mark(a);
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) mark(own); });
  }());
}());
