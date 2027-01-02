/* ClarityIQ "Explore your vision priorities" — 30-second educational trade-off tool.
   Shared module: any guide can embed it by adding
     <link rel="stylesheet" href="/css/vision-priorities.css">
     <div data-vision-priorities></div>
     <script src="/js/vision-priorities.js" defer></script>
   Runs fully in the browser (no sign-up, no email, no backend, nothing stored).
   Education only: it lists lens categories people often discuss for priorities
   like the ones tapped, the trade-offs of each, and questions for the surgeon.
   It never recommends a lens. */
(function (root) {
  'use strict';

  var QUESTIONS = [
    {
      key: 'night',
      title: 'Night driving and headlight glare',
      help: 'How much do halos, glare, or headlight rings at night matter to you?',
      options: [
        { value: 'high', label: 'Very important \u2014 I drive at night often' },
        { value: 'moderate', label: 'Moderate' },
        { value: 'low', label: 'Not a priority' }
      ]
    },
    {
      key: 'near',
      title: 'Reading and phone without glasses',
      help: 'How do you feel about glasses for reading and your phone?',
      options: [
        { value: 'minimal', label: 'Want minimal glasses up close' },
        { value: 'ok', label: 'Happy wearing reading glasses' },
        { value: 'unsure', label: 'Not sure yet' }
      ]
    },
    {
      key: 'astig',
      title: 'Astigmatism',
      help: 'Have you been told you have astigmatism?',
      options: [
        { value: 'yes', label: 'Told I have astigmatism' },
        { value: 'no', label: 'No astigmatism' },
        { value: 'unknown', label: "Don't know yet" }
      ]
    }
  ];

  var CATEGORIES = {
    monofocal: {
      name: 'Monofocal',
      what: 'One chosen focus: far, arm\u2019s length, or near.',
      tradeoff: 'Glasses for the distances it is not set for. Halos and glare can still happen, as with any lens; in randomized trials they were reported less often than with multifocals.',
      link: '/distance-or-near-vision-cataract-surgery',
      linkText: 'Far or near focus'
    },
    edof: {
      name: 'EDOF (extended depth of focus)',
      what: 'One focus stretched from far into arm\u2019s length.',
      tradeoff: 'Readers are common for small print. Some people notice halos, glare, or lower contrast in dim light.',
      link: '/monofocal-vs-multifocal-vs-edof-lens',
      linkText: 'Lens types compared'
    },
    multifocal: {
      name: 'Multifocal (full-range)',
      what: 'More than one focus: far, arm\u2019s length, and near.',
      tradeoff: 'Many people do most of the day without glasses. Halos and glare are more common than with monofocals, and getting used to it can take longer.',
      link: '/halos-after-cataract-surgery',
      linkText: 'Halos and glare'
    }
  };

  var DISCLAIMER = 'Education only. This tool does not recommend a lens. You and your surgeon decide together.';

  function valid(a) {
    return a && ['high', 'moderate', 'low'].indexOf(a.night) >= 0 &&
      ['minimal', 'ok', 'unsure'].indexOf(a.near) >= 0 &&
      ['yes', 'no', 'unknown'].indexOf(a.astig) >= 0;
  }

  /* Pure function: answers -> educational result. Order of categories is
     alphabetical-by-design fixed (monofocal, EDOF, multifocal) so the order
     never reads as a ranking. */
  function buildResult(a) {
    if (!valid(a)) throw new Error('incomplete answers');
    var summary = [];
    var notes = { monofocal: [], edof: [], multifocal: [] };

    if (a.night === 'high') {
      summary.push('Night driving and headlight glare matter a lot to you.');
      notes.monofocal.push('Often discussed when night vision matters most, because halos and glare were reported less often than with multifocals.');
      notes.edof.push('Worth asking about halos, glare, and dim-light contrast for the specific EDOF lens.');
      notes.multifocal.push('Worth asking how often people notice halos at night and how often they stay bothered by them.');
    } else if (a.night === 'moderate') {
      summary.push('Night driving and headlight glare matter somewhat to you.');
      notes.multifocal.push('Worth asking what night halos and glare might be like.');
    } else {
      summary.push('Night driving and headlight glare are not a priority for you.');
    }

    if (a.near === 'minimal') {
      summary.push('You would like to use minimal glasses for reading and your phone.');
      notes.monofocal.push('A monofocal set for near can often allow reading without glasses, but glasses are then needed for distance.');
      notes.edof.push('EDOF lenses usually cover near less than multifocals, so readers are common for small print.');
      notes.multifocal.push('Multifocals are designed to cover near as well as far.');
    } else if (a.near === 'ok') {
      summary.push('You are happy wearing reading glasses.');
      notes.monofocal.push('People who are fine wearing glasses for some tasks often talk through monofocals.');
      notes.edof.push('Readers for small print may fit easily with how you already plan to use glasses.');
    } else {
      summary.push('You are not sure yet how you feel about reading glasses.');
      notes.monofocal.push('Ask what you would still need glasses for with each focus: far, arm\u2019s length, or near.');
    }

    var categories = ['monofocal', 'edof', 'multifocal'].map(function (k) {
      var c = CATEGORIES[k];
      return { key: k, name: c.name, what: c.what, tradeoff: c.tradeoff, notes: notes[k], link: c.link, linkText: c.linkText };
    });

    var toric = null;
    if (a.astig === 'yes') {
      toric = 'You said you have been told you have astigmatism. A toric lens is an add-on designed to correct regular astigmatism, and toric versions exist for monofocal, EDOF, and multifocal lenses. Whether one would help depends on how much regular astigmatism your eye has.';
    } else if (a.astig === 'unknown') {
      toric = 'You said you don\u2019t know yet whether you have astigmatism. Your surgeon\u2019s measurements show whether you do. If there is enough regular astigmatism, a toric version of a monofocal, EDOF, or multifocal lens may come up.';
    } else {
      toric = 'You said you have no astigmatism. Your surgeon\u2019s measurements confirm this. A toric lens is only discussed when there is enough regular astigmatism to correct.';
    }

    var questions = [];
    if (a.night === 'high' || a.night === 'moderate') {
      questions.push('With each lens we are discussing, what should I expect for halos, glare, and night driving?');
    } else {
      questions.push('Which lens categories are possible for my eyes, and why not the others?');
    }
    if (a.near === 'minimal') {
      questions.push('With each option, what would I still need glasses for, including small print?');
    } else if (a.near === 'ok') {
      questions.push('If I am happy wearing reading glasses, what trade-offs would each lens category involve for me?');
    } else {
      questions.push('How do monofocal, EDOF, and multifocal lenses differ for reading and phone use without glasses?');
    }
    if (a.astig === 'yes') {
      questions.push('Do I have enough regular astigmatism for a toric lens to help, and is a toric version available with each category?');
    } else if (a.astig === 'unknown') {
      questions.push('Do I have astigmatism, is it regular, and would a toric lens come up for me?');
    } else {
      questions.push('Can you confirm my astigmatism won\u2019t change the lens discussion?');
    }

    return {
      heading: 'Trade-offs to ask your surgeon about',
      summary: summary,
      categories: categories,
      toric: toric,
      questions: questions,
      disclaimer: DISCLAIMER
    };
  }

  var api = { QUESTIONS: QUESTIONS, buildResult: buildResult, DISCLAIMER: DISCLAIMER };
  root.ClarityIQVisionPriorities = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (typeof document === 'undefined') return;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function track(cta) {
    try {
      if (typeof ciqEvent === 'function') ciqEvent('cta_click', { cta: cta });
    } catch (e) {}
  }

  function mount(host) {
    var answers = {};
    var step = 0;
    var started = false;
    var uid = 'vp-' + Math.random().toString(36).slice(2, 8);

    host.classList.add('vp-tool');
    host.innerHTML = '';

    var head = el('div', 'vp-head');
    var eyebrow = el('p', 'vp-eyebrow', '30-second tool \u00b7 no sign-up');
    var title = el('h2', 'vp-title', 'Explore your vision priorities');
    title.id = uid + '-title';
    host.setAttribute('role', 'region');
    host.setAttribute('aria-labelledby', title.id);
    head.appendChild(eyebrow);
    head.appendChild(title);
    head.appendChild(el('p', 'vp-intro', 'Tap through 3 quick questions to see the trade-offs people often discuss with their surgeon. Education only \u2014 it does not recommend a lens.'));
    host.appendChild(head);

    var body = el('div', 'vp-body');
    host.appendChild(body);

    var live = el('p', 'vp-sr');
    live.setAttribute('aria-live', 'polite');
    host.appendChild(live);

    function focusHeading(node) {
      try { node.setAttribute('tabindex', '-1'); node.focus({ preventScroll: true }); } catch (e) {}
    }

    function renderStep(moveFocus) {
      body.innerHTML = '';
      var q = QUESTIONS[step];

      var prog = el('div', 'vp-progress');
      prog.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < QUESTIONS.length; i++) {
        prog.appendChild(el('span', 'vp-dot' + (i < step ? ' is-done' : i === step ? ' is-current' : '')));
      }
      body.appendChild(prog);

      var fs = el('fieldset', 'vp-fieldset');
      var lg = el('legend', 'vp-legend');
      lg.appendChild(el('span', 'vp-step', 'Question ' + (step + 1) + ' of ' + QUESTIONS.length));
      lg.appendChild(el('span', 'vp-q', q.title));
      fs.appendChild(lg);
      fs.appendChild(el('p', 'vp-help', q.help));

      var opts = el('div', 'vp-options');
      q.options.forEach(function (o) {
        var b = el('button', 'vp-option');
        b.type = 'button';
        b.setAttribute('data-vp-value', o.value);
        b.setAttribute('aria-pressed', answers[q.key] === o.value ? 'true' : 'false');
        b.appendChild(el('span', 'vp-option-label', o.label));
        b.appendChild(el('span', 'vp-option-arrow', '\u203a'));
        b.lastChild.setAttribute('aria-hidden', 'true');
        b.addEventListener('click', function () {
          if (!started) { started = true; track('seo_priorities_start'); }
          answers[q.key] = o.value;
          if (step < QUESTIONS.length - 1) { step++; renderStep(true); }
          else renderResult(true);
        });
        opts.appendChild(b);
      });
      fs.appendChild(opts);
      body.appendChild(fs);

      if (step > 0) {
        var back = el('button', 'vp-back', '\u2190 Back');
        back.type = 'button';
        back.addEventListener('click', function () { step--; renderStep(true); });
        body.appendChild(back);
      }
      live.textContent = 'Question ' + (step + 1) + ' of ' + QUESTIONS.length + ': ' + q.title;
      if (moveFocus) focusHeading(lg);
    }

    function renderResult(moveFocus) {
      var r = buildResult(answers);
      body.innerHTML = '';
      var card = el('div', 'vp-result');

      var h = el('h3', 'vp-result-title', r.heading);
      card.appendChild(h);
      var sum = el('ul', 'vp-summary');
      r.summary.forEach(function (s) { sum.appendChild(el('li', null, s)); });
      card.appendChild(sum);

      card.appendChild(el('p', 'vp-lead', 'Lens categories people often discuss for priorities like these, in no particular order:'));
      var list = el('div', 'vp-cats');
      r.categories.forEach(function (c) {
        var item = el('div', 'vp-cat');
        item.setAttribute('data-vp-cat', c.key);
        item.appendChild(el('p', 'vp-cat-name', c.name));
        item.appendChild(el('p', 'vp-cat-what', c.what));
        var t = el('p', 'vp-cat-trade');
        t.appendChild(el('strong', null, 'Trade-off: '));
        t.appendChild(document.createTextNode(c.tradeoff));
        item.appendChild(t);
        c.notes.forEach(function (n) { item.appendChild(el('p', 'vp-cat-note', n)); });
        var lk = el('p', 'vp-cat-link');
        var a = el('a', null, 'Read more: ' + c.linkText);
        a.href = c.link;
        lk.appendChild(a);
        item.appendChild(lk);
        list.appendChild(item);
      });
      card.appendChild(list);

      var tor = el('p', 'vp-toric');
      tor.appendChild(el('strong', null, 'Astigmatism: '));
      tor.appendChild(document.createTextNode(r.toric + ' '));
      var tl = el('a', null, 'Toric lenses and astigmatism');
      tl.href = '/toric-lens-astigmatism-cataract-surgery';
      tor.appendChild(tl);
      card.appendChild(tor);

      card.appendChild(el('p', 'vp-lead', 'Questions to bring to your surgeon:'));
      var qs = el('ol', 'vp-questions');
      r.questions.forEach(function (q) { qs.appendChild(el('li', null, q)); });
      card.appendChild(qs);

      card.appendChild(el('p', 'vp-disclaimer', r.disclaimer));

      var cta = el('p', 'vp-cta');
      var btn = el('a', 'btn btn-primary', 'Start free session');
      btn.href = '/?start=1';
      btn.setAttribute('data-seo-cta', 'seo_priorities_tool');
      cta.appendChild(btn);
      card.appendChild(cta);
      card.appendChild(el('p', 'vp-cta-note', 'Talk it through in a guided voice conversation and get a written summary to bring to your surgeon.'));

      var again = el('button', 'vp-back', '\u21ba Start over');
      again.type = 'button';
      again.addEventListener('click', function () { answers = {}; step = 0; renderStep(true); });
      card.appendChild(again);

      body.appendChild(card);
      live.textContent = 'Your trade-offs are ready.';
      track('seo_priorities_result');
      if (moveFocus) focusHeading(h);
    }

    renderStep(false);
  }

  function init() {
    var hosts = document.querySelectorAll('[data-vision-priorities]');
    for (var i = 0; i < hosts.length; i++) mount(hosts[i]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof globalThis !== 'undefined' ? globalThis : this);
