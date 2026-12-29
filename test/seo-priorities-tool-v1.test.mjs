// seo-priorities-tool-v1: the top-4 guide upgrades and the shared
// "Explore your vision priorities" tool. Local only, no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const tool = createRequire(import.meta.url)('../js/vision-priorities.js');

const GUIDES = [
  'toric-lens-astigmatism-cataract-surgery',
  'distance-or-near-vision-cataract-surgery',
  'halos-after-cataract-surgery',
  'monofocal-vs-multifocal-vs-edof-lens',
];

const NIGHT = ['high', 'moderate', 'low'];
const NEAR = ['minimal', 'ok', 'unsure'];
const ASTIG = ['yes', 'no', 'unknown'];
const combos = [];
for (const night of NIGHT) for (const near of NEAR) for (const astig of ASTIG) combos.push({ night, near, astig });

function allText(r) {
  return [r.heading, ...r.summary, ...r.categories.flatMap((c) => [c.name, c.what, c.tradeoff, ...c.notes]), r.toric, ...r.questions, r.disclaimer].join(' ');
}

test('tool: 3 questions, 3 options each', () => {
  assert.equal(tool.QUESTIONS.length, 3);
  for (const q of tool.QUESTIONS) assert.equal(q.options.length, 3, q.key);
});

test('tool: every combination gives 3 categories in fixed order, 3 surgeon questions, toric note', () => {
  assert.equal(combos.length, 27);
  for (const a of combos) {
    const r = tool.buildResult(a);
    assert.deepEqual(r.categories.map((c) => c.key), ['monofocal', 'edof', 'multifocal'], JSON.stringify(a));
    assert.equal(r.questions.length, 3);
    assert.ok(r.toric && r.toric.length > 20);
    assert.equal(r.disclaimer, 'Education only. This tool does not recommend a lens. You and your surgeon decide together.');
  }
});

test('tool: incomplete answers are rejected', () => {
  assert.throws(() => tool.buildResult({ night: 'high' }));
  assert.throws(() => tool.buildResult({ night: 'x', near: 'ok', astig: 'no' }));
});

test('tool: answers change the surgeon questions', () => {
  const a = tool.buildResult({ night: 'high', near: 'minimal', astig: 'yes' }).questions.join(' ');
  const b = tool.buildResult({ night: 'low', near: 'ok', astig: 'unknown' }).questions.join(' ');
  assert.notEqual(a, b);
  assert.match(a, /toric/i);
  assert.match(a, /night driving/);
});

const BANNED = [
  /\bpatients?\b/i,
  /you should (choose|pick|get|consider)/i,
  /\bbest (lens|option|choice|for you)\b/i,
  /we recommend|recommended for you|recommend(ed)? lens/i,
  /right lens for you|ideal lens|perfect lens/i,
  /your best/i,
  /1\.4|7\.2|3\/10|9\/10/,
  /get launch pass/i,
  /\bstarter\b/i,
];

test('tool: no patient wording, no lens recommendation, no outcome stats, in logic or source', () => {
  const src = read('js/vision-priorities.js');
  for (const re of BANNED) assert.equal(re.test(src), false, 'source: ' + re);
  for (const a of combos) {
    const txt = allText(tool.buildResult(a));
    for (const re of BANNED) assert.equal(re.test(txt), false, JSON.stringify(a) + ' ' + re);
  }
});

test('tool: result CTA uses the existing session link and tracking attribute', () => {
  const src = read('js/vision-priorities.js');
  assert.match(src, /btn\.href = '\/#offer'/);
  assert.match(src, /'data-seo-cta', 'seo_priorities_tool'/);
  assert.match(src, /'Begin your session'/);
  assert.match(src, /ciqEvent\('cta_click'/);
  // no network calls of its own
  assert.equal(/fetch\(|XMLHttpRequest|sendBeacon|localStorage/.test(src), false);
});

test('guides: each of the 4 embeds the shared tool once, with its CSS and JS', () => {
  for (const g of GUIDES) {
    const h = read(g + '.html');
    assert.equal((h.match(/data-vision-priorities/g) || []).length, 1, g);
    assert.match(h, /<link rel="stylesheet" href="\/css\/vision-priorities\.css">/, g);
    assert.match(h, /<script src="\/js\/vision-priorities\.js" defer><\/script>/, g);
    assert.match(h, /href="#vision-priorities"/, g);
    assert.match(h, /<div class="quick-answer">/, g);
    // tool sits mid-page, before the end CTA
    assert.ok(h.indexOf('data-vision-priorities') < h.indexOf('seo-cta-end'), g);
    assert.ok(h.indexOf('quick-answer') < h.indexOf('<div class="glance">'), g);
  }
});

// Wave 2 (seo-all-guides-tool-and-chart-v1) rolled the tool onto the other 6 guides,
// so only non-guide pages must stay free of it.
const WAVE2 = [
  'which-lens-for-cataract-surgery',
  'questions-to-ask-cataract-surgeon',
  'monovision-cataract-surgery',
  'cataract-surgery-after-lasik',
  'light-adjustable-lens-cataract-surgery',
  'second-eye-cataract-surgery',
];

test('guides: non-guide pages are untouched by the tool', () => {
  const others = readdirSync(root).filter((f) => f.endsWith('.html') && !GUIDES.includes(f.replace('.html', '')) && !WAVE2.includes(f.replace('.html', '')));
  for (const f of others) assert.equal(read(f).includes('vision-priorities'), false, f);
});

test('guides: titles and descriptions were sharpened', () => {
  const want = {
    'toric-lens-astigmatism-cataract-surgery': 'Toric Lenses for Cataract Surgery',
    'distance-or-near-vision-cataract-surgery': 'Distance or Near Vision After Cataract Surgery?',
    'halos-after-cataract-surgery': 'Headlight Glare',
    'monofocal-vs-multifocal-vs-edof-lens': 'EDOF vs Multifocal vs Monofocal',
  };
  for (const g of GUIDES) assert.ok(read(g + '.html').includes('<title>' + want[g]) || read(g + '.html').includes('<title>Halos and ' + want[g]), g);
});

test('guides: exactly one FAQPage schema, and it matches the visible FAQ', () => {
  for (const g of GUIDES) {
    const h = read(g + '.html');
    const blocks = [...h.matchAll(/<script type="application\/ld\+json">\s*(\{[\s\S]*?\})\s*<\/script>/g)];
    assert.equal(blocks.length, 1, g);
    const data = JSON.parse(blocks[0][1]);
    const faqs = data['@graph'].filter((x) => x['@type'] === 'FAQPage');
    assert.equal(faqs.length, 1, g);
    const schema = faqs[0].mainEntity.map((q) => q.name);
    const faqHtml = h.slice(h.indexOf('id="faq-title"'));
    const visible = [...faqHtml.matchAll(/<h3>(.*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)];
    assert.deepEqual(visible.map((m) => m[1]), schema, g);
    for (const m of visible) {
      const q = faqs[0].mainEntity.find((x) => x.name === m[1]);
      const plain = m[2].replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").trim();
      assert.equal(plain, q.acceptedAnswer.text, g + ': ' + m[1]);
    }
  }
});

test('guides: new copy has no patient wording, no recommendation, no outcome stats', () => {
  for (const g of GUIDES) {
    const h = read(g + '.html');
    assert.equal(/\bpatients?\b/i.test(h), false, g);
    assert.equal(/1\.4\s*(→|-&gt;|->)\s*7\.2/.test(h), false, g);
  }
  const added = ['quick-answer'];
  for (const g of GUIDES) {
    const h = read(g + '.html');
    const qa = h.slice(h.indexOf('<div class="quick-answer">'), h.indexOf('<div class="glance">'));
    for (const re of BANNED) assert.equal(re.test(qa), false, g + ' quick answer ' + re);
    assert.ok(added);
  }
});

test('guides: header session button left alone so the paid-switch draft merges cleanly', () => {
  for (const g of GUIDES) {
    assert.match(read(g + '.html'), /<a href="\/#offer" class="btn btn-secondary" data-seo-cta="seo_session">Get launch pass<\/a>/, g);
  }
});
