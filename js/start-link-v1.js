/* Guide-page session links: open the homepage survey and carry tracking parameters. */
(function () {
  'use strict';
  function destination() {
    var u = new URL('/', location.origin);
    var current = new URLSearchParams(location.search);
    current.forEach(function (value, key) {
      if (key !== 'start') u.searchParams.append(key, value);
    });
    // If the visitor moved between pages and the current URL has no campaign,
    // carry the saved first-touch campaign, when there is one.
    try {
      var hasSource = current.has('utm_source') || current.has('src') || current.has('ref');
      if (!hasSource && typeof CIQ_SRC_STATE !== 'undefined' && CIQ_SRC_STATE && CIQ_SRC_STATE.tagged) {
        var saved = CIQ_SRC_STATE.src || {};
        ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'ref'].forEach(function (k) {
          if (k !== 'utm_medium' && !saved[k]) return;
          if (saved[k] && !u.searchParams.has(k)) u.searchParams.set(k, saved[k]);
        });
      }
    } catch (e) {}
    try {
      if (typeof CIQ_INTERNAL !== 'undefined' && CIQ_INTERNAL && !u.searchParams.has('ciq_internal')) {
        u.searchParams.set('ciq_internal', '1');
      }
    } catch (e) {}
    u.searchParams.set('start', '1');
    return u.pathname + u.search;
  }
  function isStart(a) {
    return !!a && (a.hasAttribute('data-start-link') || a.getAttribute('href') === '/?start=1');
  }
  function update(a) {
    try {
      if (!isStart(a)) return;
      a.setAttribute('data-start-link', '');
      a.setAttribute('href', destination());
    } catch (e) {}
  }
  function updateAll() {
    document.querySelectorAll('a[data-start-link], a[href="/?start=1"]').forEach(update);
  }
  ['click', 'auxclick', 'contextmenu', 'pointerdown', 'touchstart', 'focusin'].forEach(function (type) {
    document.addEventListener(type, function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (a) update(a);
    }, true);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', updateAll);
  else updateAll();
  window.addEventListener('pageshow', updateAll);
})();
