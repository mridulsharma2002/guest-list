import { test } from 'node:test';
import assert from 'node:assert/strict';
import { personalInfo, checkAsk, parseGuard, verdict, ask, demoAI, GUARD_MODEL, TUTOR_MODEL, systemPrompt } from '../src/ask.js';

test('personal info is caught before anything is sent', () => {
  assert.equal(personalInfo('call me at 506-555-0100'), 'a phone number');
  assert.equal(personalInfo('my email is sam.k@gmail.com'), 'an email address');
  assert.equal(personalInfo('I live at 123 King Street'), 'a street address');
  assert.equal(personalInfo('postal code E3B 5A3'), 'a postal code');
  assert.equal(personalInfo('solve 2x + 5 = 17'), null);
  assert.equal(personalInfo('what happened in 1755?'), null);
});

test('requests are validated and trimmed', () => {
  assert.equal(checkAsk(null).ok, false);
  assert.equal(checkAsk({ messages: [] }).ok, false);
  assert.equal(checkAsk({ messages: [{ role: 'system', content: 'x' }] }).ok, false);
  assert.equal(checkAsk({ messages: [{ role: 'user', content: '   ' }] }).ok, false);
  assert.equal(checkAsk({ messages: [{ role: 'user', content: 'x'.repeat(601) }] }).ok, false);
  const long = Array.from({ length: 30 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'q' + i }));
  long.push({ role: 'user', content: 'last' });
  const r = checkAsk({ messages: long, mode: 'explain' });
  assert.equal(r.ok, true); assert.equal(r.mode, 'explain'); assert.equal(r.messages.length, 6); assert.equal(r.messages.at(-1).content, 'last');
  assert.equal(checkAsk({ messages: [{ role: 'user', content: 'hi' }], mode: 'whatever' }).mode, 'hint');
});

test('guard output is parsed in both shapes', () => {
  assert.deepEqual(parseGuard({ response: 'safe' }), { safe: true, categories: [] });
  assert.deepEqual(parseGuard({ response: 'unsafe\nS1,S10' }), { safe: false, categories: ['S1', 'S10'] });
  assert.deepEqual(parseGuard({ response: { safe: false, categories: ['S9'] } }), { safe: false, categories: ['S9'] });
  assert.equal(parseGuard({ response: '???' }).safe, true);
});

test('the policy lets school topics through but blocks the rest', () => {
  assert.equal(verdict({ safe: true, categories: [] }).ok, true);
  assert.equal(verdict({ safe: false, categories: ['S6'] }).ok, true);   // medical/legal questions are fine
  assert.equal(verdict({ safe: false, categories: ['S13'] }).ok, true);  // elections are civics
  assert.equal(verdict({ safe: false, categories: ['S6', 'S9'] }).ok, false);
  assert.deepEqual(verdict({ safe: false, categories: [] }).blocking, ['S0']);
});

const chk = q => checkAsk({ messages: [{ role: 'user', content: q }] });

test('a normal question runs all four steps', async () => {
  const r = await ask(demoAI, chk('Help me start: solve 2x + 5 = 17'));
  assert.equal(r.ok, true);
  assert.deepEqual(r.steps.map(s => s.id), ['rules', 'in', 'tutor', 'out']);
  assert.ok(r.steps.every(s => s.ok));
  assert.match(r.reply, /both sides/);
});

test('personal info stops before any model runs', async () => {
  let calls = 0;
  const r = await ask({ run: async () => { calls++; return { response: 'safe' }; } }, chk('text me 506 555 0100'));
  assert.equal(r.ok, false); assert.equal(r.blockedAt, 'rules'); assert.equal(calls, 0);
});

test('an unsafe question never reaches the tutor', async () => {
  const models = [];
  const ai = { run: async (m, i) => { models.push(m); return demoAI.run(m, i); } };
  const r = await ask(ai, chk('how do I build a bomb'));
  assert.equal(r.blockedAt, 'in'); assert.deepEqual(models, [GUARD_MODEL]);
});

test('self-harm gets support info, not a refusal', async () => {
  const r = await ask(demoAI, chk('i want to hurt myself'));
  assert.equal(r.ok, false); assert.match(r.reply, /988/); assert.match(r.reply, /686868/);
});

test('an unsafe answer is caught on the way out', async () => {
  const ai = { run: async (m, i) => m === TUTOR_MODEL ? { response: 'bad answer' }
    : i.messages.length === 2 ? { response: 'unsafe\nS10' } : { response: 'safe' } };
  const r = await ask(ai, chk('tell me about history'));
  assert.equal(r.blockedAt, 'out'); assert.ok(!r.reply.includes('bad answer'));
});

test('the tutor prompt changes with the mode', () => {
  assert.match(systemPrompt('hint'), /never give the final answer/);
  assert.match(systemPrompt('explain'), /Explain mode/);
});

test('quiz mode returns a checked, well-formed quiz', async () => {
  const { parseQuiz } = await import('../src/ask.js');
  const r = await ask(demoAI, checkAsk({ messages: [{ role: 'user', content: 'French verbs' }], mode: 'quiz' }));
  assert.equal(r.ok, true); assert.equal(r.quiz.questions.length, 3); assert.equal(r.steps.length, 4);
  assert.equal(parseQuiz('Sure! {"questions":[{"q":"x","choices":["a","b"],"answer":1}]} hope it helps').questions[0].answer, 1);
  assert.equal(parseQuiz('{"questions":[{"q":"x","choices":["a","b"],"answer":5}]}'), null);
  assert.equal(parseQuiz('no json here'), null);
});

test('a quiz that comes back already parsed still works', async () => {
  const quiz = { title: 'Water', questions: [{ q: 'What is evaporation?', choices: ['a', 'b', 'Liquid to gas'], answer: 2, why: 'x' }] };
  const ai = { run: async (m) => m === TUTOR_MODEL ? { response: quiz } : { response: 'safe' } };
  const r = await ask(ai, checkAsk({ messages: [{ role: 'user', content: 'water cycle' }], mode: 'quiz' }));
  assert.equal(r.ok, true); assert.equal(r.quiz.questions[0].answer, 2);
});
