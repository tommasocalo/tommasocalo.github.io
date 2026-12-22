---
layout: script
---
/* What every page has:
 *
 *   1. the theme and its toggles
 *   2. how the page's blocks come into view
 *   3. the bar, under a finger
 *   4. the way back, above the title of a paper or a post
 *   5. BibTeX: the button that copies a paper's, and those that open the CV's
 *
 * All of it is enhancement: if this file never loads, nothing is hidden,
 * every link works and the theme is the system's.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function all(sel, from) { return Array.prototype.slice.call((from || document).querySelectorAll(sel)); }

  /* 1. THE THEME
   * The page has it from the start (_includes/js/start.js), and the toggles
   * show the other one by the stylesheet alone (_sass/_theme-toggle.scss).
   *
   * Without a stored choice the theme is whatever the system says, and goes
   * on following it. The first time a visitor picks one themselves, that is
   * written down, and wins on every visit with this browser. */
  (function theme() {
    var btns = all('.theme-toggle'), status = document.getElementById('theme-status');
    if (!btns.length) return;
    var media = window.matchMedia('(prefers-color-scheme: dark)');

    function stored() {
      try {
        var v = localStorage.getItem('theme');
        return v === 'light' || v === 'dark' ? v : null;
      } catch (e) { return null; }
    }
    function current() { return stored() || (media.matches ? 'dark' : 'light'); }

    /* The theme the page has or, a moment ahead of it, is about to have. */
    var name = root.getAttribute('data-theme');

    function paint(theme) {
      name = theme;
      if (root.getAttribute('data-theme') !== theme) root.setAttribute('data-theme', theme);
      root.style.colorScheme = theme;
      var meta = document.getElementById('meta-theme-color');
      if (meta) meta.setAttribute('content', theme === 'dark' ? '#15151A' : '#ffffff');
      var label = 'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' theme';
      btns.forEach(function (btn) { btn.setAttribute('aria-label', label); btn.setAttribute('title', label); });
    }

    var fade = null, turning = 0;
    function toggle() {
      /* The other one than what is on the screen, which need not be what is
         stored: a browser may refuse to store anything. */
      var next = (name || current()) === 'dark' ? 'light' : 'dark';
      name = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
      /* The page in the old colours fades over the page in the new ones, as
         between two pages (_sass/_transitions.scss): one picture over
         another, where the colours of every element would otherwise have to
         be eased one by one (.theme-anim, for a browser without it). */
      if (document.startViewTransition && !still) {
        if (fade) fade.skipTransition();
        root.classList.add('theme-fade');
        var own = fade = document.startViewTransition(function () { paint(next); });
        own.ready.catch(function () {});              /* cut short by the next press */
        own.finished.then(function () {
          if (fade !== own) return;
          fade = null;
          root.classList.remove('theme-fade');
        });
      } else {
        root.classList.add('theme-anim');
        window.setTimeout(function () { root.classList.remove('theme-anim'); }, 220);
        paint(next);
      }
      if (status) status.textContent = (next === 'dark' ? 'Dark' : 'Light') + ' theme';
      /* The new icon turns into place (_sass/_motion.scss). */
      btns.forEach(function (b) { b.classList.add('is-switching'); });
      window.clearTimeout(turning);
      turning = window.setTimeout(function () { btns.forEach(function (b) { b.classList.remove('is-switching'); }); }, 400);
    }

    btns.forEach(function (btn) { btn.addEventListener('click', toggle); });
    /* While the picture of the page fades it takes every press, and hands it
       to the root. One that was meant for a toggle is the toggle's still. */
    document.addEventListener('click', function (e) {
      if (!fade || e.target !== root) return;
      btns.some(function (btn) {
        var box = btn.getBoundingClientRect();
        var on = box.width > 0 && e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
        if (on) toggle();
        return on;
      });
    });

    if (media.addEventListener) media.addEventListener('change', function () { if (!stored()) paint(current()); });
    window.addEventListener('storage', function (e) { if (e.key === 'theme') paint(current()); });
    /* A page the browser had kept, and gone back to, has the theme it was left
       with; another may have been picked since. */
    window.addEventListener('pageshow', function (e) { if (e.persisted) paint(current()); });
    paint(current());
  }());

  /* 2. COMING INTO VIEW
   * What is below the fold when the page arrives fades in the first time it
   * is scrolled to (_sass/_motion.scss). What is already on screen has
   * arrived with the page and is marked as shown at once, before anything is
   * hidden.
   *
   * Not on a page that is loaded again or gone back to (.again, from
   * _includes/js/start.js). The browser puts such a page back where it was
   * left, and what is on screen then would have been hidden as below the
   * fold, and would be seen coming in piece by piece. All of that page is
   * there. */
  (function reveal() {
    if (still || !('IntersectionObserver' in window)) return;
    if (root.classList.contains('again')) return;
    var SEL = '.cover, .pub, .paper-section, .feature-title, .feature-text, .news-year .news-timeline__item';
    var targets = all(SEL);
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
        var group = rows.indexOf(entry.target) < 0 ? [entry.target] : all(SEL, entry.target);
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

  /* 3. THE BAR, UNDER A FINGER
   * A touch screen has no hover to answer the finger. The tap moves the mark
   * of the current section to the link at once; the page follows. Going back
   * to this page puts the mark where it belongs. */
  (function pick() {
    var nav = document.getElementById('site-nav');
    if (!nav || !window.matchMedia('(hover: none)').matches) return;
    var links = all('.site-nav__links a', nav);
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

  /* A page the browser had kept comes back with the element that was tapped
     still focused, and on iOS still looking pressed. It is let go of, unless
     the focus is the keyboard's: that one is the visitor's place. */
  window.addEventListener('pageshow', function (e) {
    var el = document.activeElement, keys = false;
    if (!e.persisted || !el || el === document.body || !el.blur) return;
    try { keys = el.matches(':focus-visible'); } catch (err) {}
    if (!keys) el.blur();
  });

  /* 4. THE WAY BACK
   * As printed (_includes/crumb.html) it leads to the list the page belongs
   * to. A visitor who came from another of the site's main pages is taken
   * back there instead, and to the place on it they left: opening a paper
   * from the home page and going back returns to the home page, not to
   * Publications. */
  (function crumb() {
    var a = document.querySelector('.crumb a');
    if (!a || !document.referrer) return;
    var from;
    try { from = new URL(document.referrer); } catch (e) { return; }
    var name = { '/': 'Home', '/cv/': 'CV', '/publications/': 'Publications', '/news/': 'News' }[from.pathname.slice('{{ site.baseurl }}'.length)];
    if (from.origin !== location.origin || !name) return;
    a.setAttribute('href', from.pathname + from.search);
    a.lastChild.nodeValue = ' ' + name;

    /* Going back through the history, not to a fresh copy of that page, is
       what returns the visitor to the place they left. It is done only when
       the entry before this page is known to be that page. */
    var anchored = false;
    window.addEventListener('hashchange', function () { anchored = true; });
    a.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var nav = window.navigation;
      if (nav && nav.entries && nav.currentEntry) {
        var entries = nav.entries(), i = nav.currentEntry.index - 1;
        /* This page's own #anchors are not the page before it. */
        while (i >= 0 && new URL(entries[i].url).pathname === location.pathname) i--;
        if (i >= 0 && new URL(entries[i].url).pathname === from.pathname) { e.preventDefault(); nav.traverseTo(entries[i].key); }
      } else if (history.length > 1 && !anchored) {
        e.preventDefault();
        history.back();
      }
    });
  }());

  /* 5. BIBTEX
   * On a paper's page, the button that copies the entry. It is printed
   * hidden: it exists only where it can work. */
  (function copy() {
    var btn = document.querySelector('.copy-btn');
    var text = btn && document.getElementById(btn.getAttribute('data-copy'));
    if (!text) return;
    var status = document.getElementById('copy-status'), timer = 0;
    btn.hidden = false;

    function done() {
      btn.textContent = 'Copied';
      btn.classList.add('is-done');
      if (status) status.textContent = 'BibTeX copied';
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        btn.textContent = 'Copy';
        btn.classList.remove('is-done');
        if (status) status.textContent = '';
      }, 1600);
    }
    function byHand() {
      var range = document.createRange(), sel = window.getSelection();
      range.selectNodeContents(text);
      sel.removeAllRanges();
      sel.addRange(range);
      try { if (document.execCommand('copy')) done(); } catch (e) {}
    }
    btn.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text.textContent).then(done, byHand);
      else byHand();
    });
  }());

  /* On the CV, the links that open an entry under its paper and close it
     again. They are buttons in all but name, so the space bar presses them
     too. */
  (function open() {
    if (!document.getElementById('cv')) return;
    function opener(e) { return e.target.closest && e.target.closest('a[role="button"][aria-controls]'); }
    document.addEventListener('click', function (e) {
      var a = opener(e), entry = a && document.getElementById(a.getAttribute('aria-controls'));
      if (!entry) return;
      e.preventDefault();
      entry.hidden = !entry.hidden;
      a.setAttribute('aria-expanded', String(!entry.hidden));
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== ' ' || !opener(e)) return;
      e.preventDefault();
      e.target.click();
    });
  }());
})();
