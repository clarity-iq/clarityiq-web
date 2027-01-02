// seo-all-guides-tool-and-chart-v1: the vision-priorities tool on the other 6
// guides, plus the cataract lens comparison chart on the lens guide. Local only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');

const WAVE1 = [
  'toric-lens-astigmatism-cataract-surgery',
  'distance-or-near-vision-cataract-surgery',
  'halos-after-cataract-surgery',
  'monofocal-vs-multifocal-vs-edof-lens',
];
const WAVE2 = [
  'which-lens-for-cataract-surgery',
  'questions-to-ask-cataract-surgeon',
  'monovision-cataract-surgery',
  'cataract-surgery-after-lasik',
  'light-adjustable-lens-cataract-surgery',
  'second-eye-cataract-surgery',
];
const ALL = [...WAVE1, ...WAVE2];
const WL = 'which-lens-for-cataract-surgery';

// Visible text only: drop scripts, styles, tags (so source URLs like
// medlineplus .../patientinstructions/ are not counted as page wording).
function visible(h) {
  return h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
}

const RECO = [
  /you should (choose|pick|get|consider)/i,
  /\bbest (lens|option|choice|for you)\b/i,
  /we recommend|recommended for you|recommend(ed)? lens/i,
  /right lens for you|ideal lens|perfect lens/i,
  /your best/i,
];

test('all 10 guides embed the shared tool once, with its CSS, JS and jump link', () => {
  assert.equal(ALL.length, 10);
  for (const g of ALL) {
    const h = read(g + '.html');
    assert.equal((h.match(/data-vision-priorities/g) || []).length, 1, g);
    assert.equal((h.match(/id="vision-priorities"/g) || []).length, 1, g);
    assert.match(h, /<link rel="stylesheet" href="\/css\/vision-priorities\.css">/, g);
    assert.match(h, /<script src="\/js\/vision-priorities\.js" defer><\/script>/, g);
    assert.match(h, /<a href="#vision-priorities">Vision priorities tool<\/a>/, g);
    assert.match(h, /<noscript><p class="note">The 30-second/, g);
    // mid-page: after the jump bar, before the end CTA
    assert.ok(h.indexOf('<nav class="jump"') < h.indexOf('data-vision-priorities'), g);
    assert.ok(h.indexOf('data-vision-priorities') < h.indexOf('seo-cta-end'), g);
  }
});

test('wave 2 guides: no patient wording in visible text, no lens recommendation added', () => {
  for (const g of WAVE2) {
    const v = visible(read(g + '.html')).replace(/doctor-patient relationship/g, '');
    assert.equal(/\bpatients?\b/i.test(v), false, g);
    assert.equal(/1\.4\s*(→|->)\s*7\.2|3\/10|9\/10/.test(v), false, g);
  }
});

test('comparison chart: present near the top of the lens guide with a jump link', () => {
  const h = read(WL + '.html');
  assert.equal((h.match(/id="comparison-chart"/g) || []).length, 1);
  assert.match(h, /<a href="#comparison-chart">Comparison chart<\/a>/);
  const chart = h.indexOf('id="comparison-chart"');
  assert.ok(h.indexOf('<div class="glance">') < chart, 'after at a glance');
  assert.ok(chart < h.indexOf('<h2 id="goals">'), 'before goals');
  assert.match(h, /<table class="compare lens-chart">/);
  for (const col of ['Monofocal', 'EDOF (extended range)', 'Multifocal (full range)']) assert.ok(h.includes('<th scope="col">' + col + '</th>'), col);
  for (const row of ['Focus range', 'Glasses afterward', 'Halos and glare at night', 'Typical cost']) assert.ok(h.includes('<th scope="row">' + row + '</th>'), row);
  assert.equal((h.match(/data-label="(Monofocal|EDOF|Multifocal)"/g) || []).length, 12);
});

test('comparison chart: add-ons note, accommodating note, and exact disclaimer', () => {
  const h = read(WL + '.html');
  const block = h.slice(h.indexOf('id="comparison-chart"'), h.indexOf('<h2 id="goals">'));
  assert.match(block, /Toric \(for regular astigmatism\)/);
  assert.match(block, /Monovision \/ mini-monovision/);
  assert.match(block, /Light-adjustable lens/);
  assert.match(block, /accommodating lenses/);
  assert.ok(block.includes('Education only. This chart does not recommend a lens. You and your surgeon decide together.'));
  for (const re of RECO) assert.equal(re.test(visible(block)), false, String(re));
  assert.equal(/\bpatients?\b/i.test(visible(block)), false);
  // mobile stacking styles reused from the existing comparison table
  assert.match(h, /table\.compare td::before \{ content: attr\(data-label\)/);
});

test('lens guide: title and descriptions signal the comparison chart', () => {
  const h = read(WL + '.html');
  const t = 'Cataract Lens Comparison Chart: Monofocal, EDOF &amp; Multifocal';
  assert.ok(h.includes('<title>' + t + '</title>'));
  assert.ok(h.includes('<meta property="og:title" content="' + t + '">'));
  assert.ok(h.includes('<meta name="twitter:title" content="' + t + '">'));
  assert.ok(t.replace('&amp;', '&').length <= 65);
  assert.equal((h.match(/content="Compare monofocal, EDOF and multifocal cataract lenses side by side/g) || []).length, 3);
});

test('header session button left alone on all 10 guides (paid-switch draft merges cleanly)', () => {
  for (const g of ALL) {
    assert.match(read(g + '.html'), /<a href="\/\?start=1" data-start-link class="btn btn-secondary" data-seo-cta="seo_session">Start free<\/a>/, g);
  }
});

test('sitemap lastmod 2026-12-25 on the 6 updated guides; llms.txt notes all 10 guides and the chart', () => {
  const sm = read('sitemap.xml');
  for (const g of WAVE2) {
    const i = sm.indexOf('<loc>https://clarityiq.ai/' + g + '</loc>');
    assert.ok(i > 0, g);
    assert.match(sm.slice(i, i + 120), /<lastmod>2026-12-25<\/lastmod>/, g);
  }
  const l = read('llms.txt');
  assert.match(l, /All 10 guides include an interactive 30-second/);
  assert.match(l, /side-by-side cataract lens comparison chart/);
});
