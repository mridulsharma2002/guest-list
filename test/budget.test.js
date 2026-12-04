import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reserve, settle, neuronsFor, WORST_PER_ASK, FREE_DAILY } from '../src/budget.js';
import { ask, checkAsk, systemPrompt, MAX_ANSWER_TOKENS, TUTOR_MODEL, GUARD_MODEL } from '../src/ask.js';

const T = Date.parse('2026-12-04T15:00:00Z');

test('the meter stops before the cap, never after', () => {
  let s = { day: '', used: 0 }, n = 0;
  for (;;) { const r = reserve(s, 1500, WORST_PER_ASK, T); if (!r.ok) break; s = r.state; n++; }
  assert.equal(n, Math.floor(1500 / WORST_PER_ASK));
  assert.ok(s.used <= 1500);
});

test('the meter resets at midnight UTC', () => {
  const r = reserve({ day: '2026-12-04', used: 1500 }, 1500, WORST_PER_ASK, Date.parse('2026-12-05T00:00:01Z'));
  assert.equal(r.ok, true); assert.equal(r.state.used, WORST_PER_ASK);
});

test('settling swaps the reservation for the real cost', () => {
  assert.equal(settle({ day: '2026-12-04', used: 220 }, 220, 40, T).used, 40);
  assert.equal(settle({ day: '2026-12-04', used: 220 }, 220, 300, T).used, 300);
  assert.equal(settle({ day: '2026-12-03', used: 220 }, 220, 40, T).day, '2026-12-03');
});

test('real cost comes from token usage', () => {
  assert.equal(neuronsFor(TUTOR_MODEL, { prompt_tokens: 1e6, completion_tokens: 0 }), 26668);
  assert.equal(neuronsFor(GUARD_MODEL, { prompt_tokens: 0, completion_tokens: 1e6 }), 2730);
  assert.equal(neuronsFor('nope', { prompt_tokens: 1 }), null);
});

test('the worst possible question still fits in the reservation', () => {
  // Longest allowed chat, counted pessimistically at 2.5 characters per token,
  // plus ~400 tokens of Llama Guard's own instructions on each check.
  const long = []; for (let i = 0; i < 20; i++) long.push({ role: i % 2 ? 'assistant' : 'user', content: 'x'.repeat(5000) });
  long.push({ role: 'user', content: 'y'.repeat(600) });
  const { messages } = checkAsk({ messages: long });
  const tok = c => Math.ceil(c / 2.5);
  const chatChars = systemPrompt('hint').length + messages.reduce((a, m) => a + m.content.length, 0);
  const tutor = neuronsFor(TUTOR_MODEL, { prompt_tokens: tok(chatChars), completion_tokens: MAX_ANSWER_TOKENS });
  const gIn = neuronsFor(GUARD_MODEL, { prompt_tokens: tok(600) + 400, completion_tokens: 10 });
  const gOut = neuronsFor(GUARD_MODEL, { prompt_tokens: tok(600) + MAX_ANSWER_TOKENS + 400, completion_tokens: 10 });
  const worst = tutor + gIn + gOut;
  assert.ok(worst <= WORST_PER_ASK, `worst case ${worst.toFixed(1)} > ${WORST_PER_ASK}`);
});

test('daily caps for dev + prod stay inside the free allowance', async () => {
  const cfg = (await import('node:fs')).readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
  const caps = [...cfg.matchAll(/"AI_DAILY_NEURONS": "(\d+)"/g)].map(m => Number(m[1]));
  assert.equal(caps.length, 2);
  assert.ok(caps.reduce((a, b) => a + b, 0) + WORST_PER_ASK <= FREE_DAILY);
});

test('every AI call is counted', async () => {
  const ai = { run: async (m) => m === TUTOR_MODEL ? { response: 'hi', usage: { prompt_tokens: 10, completion_tokens: 5 } } : { response: 'safe', usage: { prompt_tokens: 3, completion_tokens: 1 } } };
  const r = await ask(ai, checkAsk({ messages: [{ role: 'user', content: 'what is a cell' }] }));
  assert.deepEqual(r.usage.map(u => u.model), [GUARD_MODEL, TUTOR_MODEL, GUARD_MODEL]);
});
