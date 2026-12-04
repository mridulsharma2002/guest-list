// The zero-cost guard. Workers AI gives every account 10,000 free "neurons" a day (reset 00:00 UTC).
// We keep our own daily meter well under that, so the AI simply switches off for the day instead of
// ever reaching anything billable.
//
// Prices in neurons per million tokens, from developers.cloudflare.com/workers-ai/platform/pricing (Nov 2026).
export const NEURONS_PER_M = {
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast': { in: 26668, out: 204805 },
  '@cf/meta/llama-guard-3-8b': { in: 44003, out: 2730 },
};
export const FREE_DAILY = 10000;
// The most one question can cost: history is capped (src/ask.js), answers are capped at 300 tokens.
export const WORST_PER_ASK = 220;

export function neuronsFor(model, usage) {
  const p = NEURONS_PER_M[model];
  if (!p || !usage) return null;
  return ((usage.prompt_tokens || 0) * p.in + (usage.completion_tokens || 0) * p.out) / 1e6;
}

export const today = (now = Date.now()) => new Date(now).toISOString().slice(0, 10); // UTC, same clock as Cloudflare's reset

// Pure bookkeeping so it can be unit tested. state = { day, used }.
export function reserve(state, cap, amount, now = Date.now()) {
  const day = today(now);
  const used = state.day === day ? state.used : 0;
  if (used + amount > cap) return { ok: false, state: { day, used }, left: Math.max(0, cap - used) };
  return { ok: true, state: { day, used: used + amount }, left: cap - used - amount };
}

export function settle(state, reserved, actual, now = Date.now()) {
  const day = today(now);
  if (state.day !== day) return state; // a new day started mid-question: nothing to refund
  // Never refund below zero, never count more than we reserved... unless the real number is higher.
  return { day, used: Math.max(0, state.used - reserved + actual) };
}
