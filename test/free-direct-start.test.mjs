import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('free-direct-start: sets CIQ_FREE_DIRECT from /get-rung-price and branches after survey submit', () => {
  assert.match(html, /let CIQ_FREE_DIRECT = false;/);
  assert.match(html, /CIQ_FREE_DIRECT = free && data\.free_direct === true;/);
  assert.match(html, /async function ciqStartFreeSession\(btn, surveyId\)/);
  assert.match(html, /PROXY_URL \+ '\/create-free-session'/);
  assert.match(html, /if \(CIQ_FREE_DIRECT\)/);
});

test('free-direct-start: falls back to ciqStartCheckout if Worker says checkout_required or paid_mode_active', () => {
  assert.match(html, /checkout_required/);
  assert.match(html, /paid_mode_active/);
  assert.match(html, /Opening your session/);
});
