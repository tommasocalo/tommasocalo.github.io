/* The points of a pager, which it has on a phone (_includes/pager.html,
 * _sass/_pager.scss): one for each of a series, the one it is at drawn out. A
 * tap on them, or a finger going along them, goes to that place.
 *
 * The deck of news and the row of papers, which come after this in
 * assets/js/home.js, ask for theirs with __points(pager, go). They call what
 * they get with the place they are at; go is called with the place asked for.
 */
window.__points = function (pager, go) {
  'use strict';

  var box = pager && pager.querySelector('.pager__points');
  if (!box) return function () {};
  var points = Array.prototype.slice.call(box.children), at = 0;
  var from = null, along = false;

  function ask(e) {
    var line = box.getBoundingClientRect();
    var i = Math.floor((e.clientX - line.left) / line.width * points.length);
    i = Math.min(points.length - 1, Math.max(0, i));
    if (i !== at) go(i);
  }

  box.addEventListener('click', ask);
  // A finger that goes up or down over them scrolls the page (touch-action, in
  // the stylesheet), and is let go of here.
  box.addEventListener('pointerdown', function (e) { from = e.clientX; along = false; });
  box.addEventListener('pointermove', function (e) {
    if (from === null) return;
    if (Math.abs(e.clientX - from) > 6) along = true;
    if (along) ask(e);
  });
  ['pointerup', 'pointercancel'].forEach(function (type) {
    window.addEventListener(type, function () { from = null; });
  });

  return function (i) {
    if (i === at || !points[i]) return;
    points[at].classList.remove('is-on');
    points[i].classList.add('is-on');
    at = i;
  };
};
