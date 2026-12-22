// The Google tag. Its script is several times the size of the rest of the
// page's: it is asked for when the page has loaded and the browser has nothing
// else to do. A page made ready and never opened is not a visit, and does not
// ask for it.
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
(function () {
  function tag() {
    gtag('js', new Date());
    gtag('config', 'G-YMVTT71WC1');
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=G-YMVTT71WC1';
    document.head.appendChild(s);
  }
  function whenIdle() {
    if (window.requestIdleCallback) requestIdleCallback(tag, { timeout: 2000 });
    else setTimeout(tag, 300);
  }
  function whenLoaded() {
    if (document.readyState === 'complete') whenIdle();
    else window.addEventListener('load', whenIdle);
  }
  if (document.prerendering) document.addEventListener('prerenderingchange', whenLoaded, { once: true });
  else whenLoaded();
})();
