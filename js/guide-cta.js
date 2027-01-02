/* Guide-page funnel CTAs: in-page free-guide signup, session link,
   sticky mobile bar, CTA-view events, and a one-question end widget.
   Reuses the homepage Worker endpoint (mailerlite-subscribe) and ciqEvent.
   Does not recommend a lens or make outcome claims.
   cta_view and article_feedback are sent from this file; they need a
   one-line Worker EVENT_NAMES add before go-live or they will be dropped. */
(function () {
  'use strict';
  const CLIENT_KEY = '58e955745eaf504e679cf0d00f8d63311cb8e5e486006a50';

  function ciq() {
    return {
      proxy: typeof PROXY_URL === 'string' ? PROXY_URL : '',
      src: typeof CIQ_SRC === 'object' && CIQ_SRC ? CIQ_SRC : {},
      event: typeof ciqEvent === 'function' ? ciqEvent : function () {},
      once: typeof ciqOnce === 'function' ? ciqOnce : function () { return true; }
    };
  }

  function fire(name, extra) {
    try { ciq().event(name, extra || {}); } catch (e) {}
  }

  function fireCta(cta) {
    if (!cta) return;
    try {
      if (ciq().once('ciq_cta:' + cta)) fire('cta_click', { cta: cta });
    } catch (e) {}
  }

  /* CTA view: one event per surface per page view. Name is cta_view
     (cta = inline|end|sticky|feedback). Dropped by the Worker until allowlisted. */
  function watchViews() {
    if (!('IntersectionObserver' in window)) return;
    var seen = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var surface = el.getAttribute('data-cta-view');
        if (!surface || seen[surface]) return;
        seen[surface] = true;
        fire('cta_view', { cta: surface });
        io.unobserve(el);
      });
    }, { threshold: 0.4 });
    document.querySelectorAll('[data-cta-view]').forEach(function (el) { io.observe(el); });
  }

  function bindForms() {
    var api = ciq();
    document.querySelectorAll('.js-guides-form').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var cta = form.getAttribute('data-seo-cta') || 'seo_guides';
        fireCta(cta);
        var firstInput = form.querySelector('input[name="first_name"]');
        var emailInput = form.querySelector('input[name="email"]');
        var note = form.parentNode.querySelector('.exit-form-note');
        var btn = form.querySelector('button[type="submit"]');
        var firstName = firstInput ? firstInput.value.trim() : '';
        var email = emailInput ? emailInput.value.trim() : '';
        if (note) {
          note.textContent = '';
          note.className = 'exit-form-note';
        }
        if (btn) {
          btn.disabled = true;
          var originalText = btn.textContent;
        }
        if (btn) btn.textContent = 'Sending…';

        function restore() {
          if (btn) {
            btn.disabled = false;
            btn.textContent = originalText;
          }
        }

        if (!api.proxy) {
          if (note) {
            note.textContent = "Sorry, that didn't go through. Please try again in a moment.";
            note.classList.add('error');
          }
          restore();
          return;
        }

        fetch(api.proxy + '/mailerlite-subscribe', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-ClarityIQ-Key': CLIENT_KEY
          },
          body: JSON.stringify({ email: email, first_name: firstName, src: api.src })
        }).then(function (res) {
          if (!res.ok) throw new Error('Subscribe failed');
          if (note) {
            note.textContent = "You're in — check your inbox for the guides.";
            note.classList.add('success');
          }
          form.reset();
        }).catch(function () {
          if (note) {
            note.textContent = "Sorry, that didn't go through. Please try again in a moment.";
            note.classList.add('error');
          }
        }).then(restore);
      });
    });
  }

  function bindFeedback() {
    document.querySelectorAll('.seo-feedback').forEach(function (box) {
      box.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('[data-feedback]') : null;
        if (!btn) return;
        var answer = btn.getAttribute('data-feedback');
        if (!answer || box.getAttribute('data-answered')) return;
        box.setAttribute('data-answered', answer);
        fire('article_feedback', { cta: answer });
        var prompt = box.querySelector('.seo-feedback-prompt');
        var thanks = box.querySelector('.seo-feedback-thanks');
        if (prompt) prompt.hidden = true;
        if (thanks) {
          thanks.hidden = false;
          if (answer === 'no') {
            thanks.innerHTML = 'Thanks — that helps. You can get the free guides above, or <a href="/?start=1" data-start-link>Start free session</a>.';
          }
        }
      });
    });
  }

  function bindSticky() {
    var bar = document.querySelector('.seo-sticky');
    if (!bar) return;
    var mq = window.matchMedia('(max-width: 900px)');
    var covers = Array.prototype.slice.call(document.querySelectorAll('.js-guides-form, .seo-cta-inline, .seo-cta-end'));
    var coverVisible = false;
    var scrolled = false;

    function update() {
      var show = mq.matches && scrolled && !coverVisible;
      bar.hidden = !show;
      document.body.classList.toggle('has-seo-sticky', show);
    }

    function onScroll() {
      scrolled = (window.scrollY || document.documentElement.scrollTop || 0) > 280;
      update();
    }

    if ('IntersectionObserver' in window && covers.length) {
      var io = new IntersectionObserver(function (entries) {
        coverVisible = entries.some(function (e) { return e.isIntersecting; });
        update();
      }, { threshold: 0.12 });
      covers.forEach(function (el) { io.observe(el); });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    if (mq.addEventListener) mq.addEventListener('change', update);
    else if (mq.addListener) mq.addListener(update);
    onScroll();
  }

  function init() {
    bindForms();
    bindFeedback();
    bindSticky();
    watchViews();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
