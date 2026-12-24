// paid-switch-v1: the site sells one thing (the Session), a paid click goes
// straight to Stripe, and free mode still asks the survey first. Local only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const pages = readdirSync(root).filter((f) => f.endsWith('.html'));
const index = read('index.html');

test('no page offers a Starter or an upgrade', () => {
  for (const f of pages) assert.equal(/starter|upgrade your session|upgrade during/i.test(read(f)), false, f);
  assert.deepEqual([...new Set([...index.matchAll(/data-checkout-tier="([a-z]+)">/g)].map((m) => m[1]))], ['session']);
});

test('all 11 guide pages use the neutral button text, with tracking kept', () => {
  const guides = pages.filter((f) => read(f).includes('data-seo-cta="seo_session"'));
  assert.equal(guides.length, 11);
  for (const f of guides) {
    assert.match(read(f), /data-seo-cta="seo_session">Begin your session<\/a>/, f);
    assert.equal(/Get launch pass/i.test(read(f)), false, f);
  }
});

test('checkout: paid goes straight to Stripe; a free rung asks the survey first', async () => {
  const i = index.indexOf('async function ciqStartCheckout(');
  const fn = index.slice(i, index.indexOf('\n}\n', i) + 2);
  for (const [reply, goes, surveys] of [
    [{ url: 'https://checkout.stripe.com/test' }, true, 0], [{ error: 'survey_required' }, false, 1],
  ]) {
    let surveyed = 0; let sent;
    const ctx = vm.createContext({
      PROXY_URL: 'https://worker.test', CLIENT_KEY: 'k', CIQ_SRC: {}, CIQ_FREE: false, JSON, Error,
      window: { location: { href: '' } }, console: { error() {} }, alert() { throw new Error('alert'); },
      document: { documentElement: { classList: { add() {} } } }, ciqOpenSurvey: () => { surveyed++; },
      fetch: async (u, init) => { sent = JSON.parse(init.body); return { ok: !!reply.url, json: async () => reply }; },
    });
    vm.runInContext(fn, ctx);
    await ctx.ciqStartCheckout({ innerHTML: '', style: {} }, 'session');
    assert.deepEqual(sent, { tier: 'session', src: {} });
    assert.equal(ctx.window.location.href !== '', goes);
    assert.equal(surveyed, surveys);
  }
});

test('terms and privacy match the paid flow', () => {
  assert.match(read('terms.html'), /one paid option is available: the IOL ClarityIQ Session/);
  assert.match(read('privacy.html'), /asked after payment, and optional, for a paid session/);
  assert.match(read('privacy.html'), /pay extra out of pocket/);
});
