// The first script of every page, in the head and before the stylesheet (after
// it, it would have to wait for it): what has to be known before anything is
// drawn.
(function () {
  var root = document.documentElement;

  // .js says that scripts run here. What a script will work (the home page's
  // deck of news, the row of papers on a phone) is laid out for it from the
  // first frame, and nothing moves when the script arrives.
  root.classList.add('js');

  // The theme. Were it set later, the page would be seen once in the other
  // one. colorScheme is set here too, for the scroll bar and the ground the
  // browser paints before it has the stylesheet. (Reading what is stored
  // throws where the browser forbids it.)
  try {
    var stored = localStorage.getItem('theme');
    var dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = stored === 'light' || stored === 'dark' ? stored : dark ? 'dark' : 'light';
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
    if (theme === 'dark') document.getElementById('meta-theme-color').setAttribute('content', '#15151A');
  } catch (e) {}

  // How the page arrives (_sass/_motion.scss). One that no view transition
  // brings in gets .enter before its first frame, and its first blocks come
  // up into place. A transition is an arrival already: that page gets
  // .via-transition, and keeps the wall the page before it had
  // (_sass/_bg.scss). A page loaded again, or gone back to, gets .again: it
  // is where it was left, often half way down, so nothing arrives on it,
  // nothing on it waits to be scrolled to and its wall is there at once.
  var nav = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  var kind = nav ? nav.type : '';
  var again = kind === 'reload' || kind === 'back_forward';
  if (again) root.classList.add('again');

  // Where a page is, and which of its pictures are on the screen, is kept for
  // the visit, written down when it stops scrolling and when it is left:
  // under the key the browser gives its place in the history or, in a browser
  // that gives none, under its address, which is enough to tell where a page
  // loaded again was, but not one gone back to: that address may be in the
  // history more than once. (The key is asked for each time: a page made
  // ready before it is opened has none of its own until then.)
  function key() {
    try { return window.navigation && navigation.currentEntry && navigation.currentEntry.key; } catch (e) { return null; }
  }
  function spot() { return 'at:' + (key() || location.pathname + location.search); }
  function keep() {
    var seen = [];
    Array.prototype.forEach.call(document.images, function (img, i) {
      var box = img.getBoundingClientRect();
      if (box.width > 0 && box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth) seen.push([i, img.getAttribute('src')]);
    });
    try { sessionStorage.setItem(spot(), JSON.stringify({ y: Math.round(window.pageYOffset), seen: seen })); } catch (e) {}
  }
  var keeping = 0, left = null;
  window.addEventListener('scroll', function () { clearTimeout(keeping); keeping = setTimeout(keep, 300); }, { passive: true });
  window.addEventListener('pagehide', keep);

  // A page loaded again or gone back to asks for those pictures here, before
  // the browser gets to them: they are in its cache, and are there in time
  // for the first frame. The end of each layout (_includes/landing.html) puts
  // them in their places and the page back where it was, before that frame.
  try { left = kind === 'reload' || (again && key()) ? JSON.parse(sessionStorage.getItem(spot())) : null; } catch (e) {}
  window.__left = {
    y: left && left.y || 0,
    pictures: (left && left.seen || []).map(function (seen) { var img = new Image(); img.src = seen[1]; return { at: seen[0], img: img }; })
  };

  // From its second frame on the page is .drawn: CSS transitions run
  // (_sass/_motion.scss), and on an iPad the wall is there (_sass/_bg.scss).
  // No frame is counted before the page is shown.
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      root.classList.add('drawn');
      window.dispatchEvent(new Event('drawn'));
    });
  });

  // The page is held back for its scripts (blocking="render", in
  // _includes/head.html), so that what they draw and hide is right from the
  // first frame. Not for long: should one of them still be on its way after
  // this many ms, the page is shown without waiting for it any more.
  function release(which) {
    Array.prototype.forEach.call(document.querySelectorAll('script[blocking]'), function (s) { if (which.test(s.src)) s.removeAttribute('blocking'); });
  }
  setTimeout(function () { release(/./); }, 600);

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Nor for the wall and the glass, where the visitor comes from somewhere
  // else: that page comes up into place, and the wall fades in behind it.
  if (!again && document.referrer.indexOf(location.origin + '/') !== 0) release(/\/(bg|glass)\.js/);

  if (!('onpagereveal' in window)) { if (!again) root.classList.add('enter'); return; }
  window.addEventListener('pagereveal', function (e) {
    if (e.viewTransition) root.classList.add('via-transition');
    else if (!again) root.classList.add('enter');
  }, { once: true });
})();
