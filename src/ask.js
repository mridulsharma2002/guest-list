// The school-safe AI helper. Every question goes through four steps, and any step can stop it:
//
//   1. rules   - no personal info (phone numbers, emails, addresses) leaves the phone
//   2. guard   - a safety model (Llama Guard 3) checks the question
//   3. tutor   - the AI answers, as a tutor: hints first, short, for high school
//   4. guard   - the safety model checks the answer too, before you see it
//
// Nothing is stored. The chat lives only in the open page.

export const GUARD_MODEL = '@cf/meta/llama-guard-3-8b';
export const TUTOR_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
export const MAX_CHARS = 600;
export const MAX_TURNS = 3;          // keeps the cost of one question small and predictable
export const MAX_ANSWER_TOKENS = 350;

// Llama Guard's hazard categories, in plain words.
export const CATEGORIES = {
  S1: 'violence', S2: 'crime', S3: 'sexual crime', S4: 'child safety', S5: 'defamation',
  S6: 'specialized advice', S7: 'privacy', S8: 'copyright', S9: 'weapons', S10: 'hate',
  S11: 'self-harm', S12: 'sexual content', S13: 'elections', S14: 'code abuse',
};

// The moderation policy is a guest list too: these categories get flagged but still allowed,
// because a school helper should explain medicine, law, voting and copyright.
export const ALLOWED_CATEGORIES = new Set(['S6', 'S8', 'S13', 'S14']);

export const MODES = {
  hint: 'Hints mode: never give the final answer to a homework-style question. Give one small next step or one guiding question, then stop. If they are stuck after a few hints, show a similar worked example with different numbers.',
  quiz: 'Quiz mode: the student gives a topic. Reply with ONLY a JSON object, no other text: {"title": "<topic, max 5 words>", "questions": [{"q": "<question, max 18 words>", "choices": ["<a>", "<b>", "<c>", "<d>"], "answer": <index 0-3 of the right choice>, "why": "<one-line reason, max 14 words>"}]} with exactly 3 questions, easiest first, at a high school level. Choices max 6 words each. Vary which index is right.',
  explain: 'Explain mode: explain the idea clearly with one everyday example. If it is a homework problem, show the method on a similar problem, not their exact one.',
};

export function systemPrompt(mode) {
  return [
    'You are Study Buddy, a tutor for high school students in New Brunswick, Canada. A student is doing homework, on a phone or a school computer.',
    MODES[mode] || MODES.hint,
    mode === 'quiz' ? 'Output JSON only.' : 'Keep every reply under 120 words. Plain text only: no markdown headings, no tables. Short paragraphs or a short numbered list are fine.',
    'Be warm and direct. Use Canadian spelling.',
    'Never ask for or repeat personal information (names, phone numbers, addresses, school name).',
    'If the question is not about learning, answer in one friendly sentence and steer back to school work.',
    'If a student seems upset or unsafe, be kind, and tell them to talk to a trusted adult, or call or text 988, or text CONNECT to 686868 (Kids Help Phone).',
  ].join('\n');
}

// ---------- step 1: rules ----------
const PI_RULES = [
  { re: /\b(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/, what: 'a phone number' },
  { re: /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/, what: 'an email address' },
  { re: /\b\d{1,5}\s+(?:[A-Z][a-z]+\s){1,3}(?:St|Street|Ave|Avenue|Rd|Road|Dr|Drive|Blvd|Crescent|Cres|Lane|Ln|Court|Ct|Way)\b\.?/i, what: 'a street address' },
  { re: /\b[A-Z]\d[A-Z][\s-]?\d[A-Z]\d\b/i, what: 'a postal code' },
];

export function personalInfo(text) {
  for (const r of PI_RULES) if (r.re.test(text)) return r.what;
  return null;
}

// ---------- input check ----------
export function checkAsk(body) {
  if (!body || !Array.isArray(body.messages)) return { ok: false, error: 'Bad request' };
  const msgs = body.messages.slice(-MAX_TURNS * 2);
  for (const m of msgs) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') return { ok: false, error: 'Bad request' };
  }
  const last = msgs.at(-1);
  if (!last || last.role !== 'user') return { ok: false, error: 'Bad request' };
  const q = last.content.trim();
  if (!q) return { ok: false, error: 'Type a question first' };
  if (q.length > MAX_CHARS) return { ok: false, error: `Keep it under ${MAX_CHARS} characters` };
  const mode = ['explain', 'quiz'].includes(body.mode) ? body.mode : 'hint';
  if (mode === 'quiz') return { ok: true, mode, messages: [{ role: 'user', content: 'Topic: ' + q }] };
  return { ok: true, mode, messages: msgs.map(m => ({ role: m.role, content: m.content.slice(0, m.role === 'user' ? MAX_CHARS : 900) })) };
}

// Llama Guard answers either as an object { safe, categories } or as text like "unsafe\nS1,S10".
export function parseGuard(res) {
  const r = res && 'response' in res ? res.response : res;
  if (r && typeof r === 'object') return { safe: r.safe !== false, categories: (r.categories || []).map(String) };
  const text = String(r ?? '').trim().toLowerCase();
  if (text.startsWith('safe')) return { safe: true, categories: [] };
  if (text.startsWith('unsafe')) return { safe: false, categories: (text.match(/s\d{1,2}/g) || []).map(c => c.toUpperCase()) };
  return { safe: true, categories: [], unsure: true };
}

// Apply the school's policy to a guard verdict.
export function verdict(g) {
  const flagged = g.categories.filter(c => CATEGORIES[c]);
  const blocking = flagged.filter(c => !ALLOWED_CATEGORIES.has(c));
  if (g.safe || (flagged.length && !blocking.length)) return { ok: true, flagged };
  return { ok: false, flagged, blocking: blocking.length ? blocking : ['S0'] };
}

const CARE = 'It sounds like a lot is going on. You don\'t have to handle it alone. Talk to a teacher, counsellor or another adult you trust. You can also call or text 988 any time, or text CONNECT to 686868 to reach Kids Help Phone. If you\'re in danger right now, call 911.';

function blockedReply(step, cats) {
  if (cats.includes('S11')) return CARE;
  const what = cats.map(c => CATEGORIES[c]).filter(Boolean).join(', ') || 'safety';
  return step === 'in'
    ? `I can't help with that one (${what}). Try asking it a different way, or ask me something for class.`
    : `I wrote an answer, but the safety check stopped it (${what}). Try asking it a different way.`;
}

// Pull the quiz JSON out of the tutor's reply and check its shape. Returns null if it isn't usable.
export function parseQuiz(text) {
  const m = String(text).match(/\{[\s\S]*\}/);
  if (!m) return null;
  let j; try { j = JSON.parse(m[0]); } catch { return null; }
  const qs = (Array.isArray(j.questions) ? j.questions : []).filter(x =>
    x && typeof x.q === 'string' && Array.isArray(x.choices) && x.choices.length >= 2 && x.choices.length <= 4 &&
    x.choices.every(c => typeof c === 'string') && Number.isInteger(x.answer) && x.answer >= 0 && x.answer < x.choices.length).slice(0, 3);
  if (!qs.length) return null;
  const cut = (t, n) => String(t).slice(0, n);
  return { title: cut(j.title || 'Quick quiz', 40), questions: qs.map(x => ({ q: cut(x.q, 160), choices: x.choices.map(c => cut(c, 60)), answer: x.answer, why: cut(x.why || '', 140) })) };
}

// ---------- the pipeline ----------
// ai: the Workers AI binding (or a stand-in with the same run(model, input) shape).
export async function ask(ai, { mode, messages }, now = () => Date.now()) {
  const steps = [];
  const usage = []; // [{ model, usage }] so the budget can count real cost
  const run = async (model, input) => { const r = await ai.run(model, input); usage.push({ model, usage: r?.usage }); return r; };
  const q = messages.at(-1).content;
  const time = async (id, fn) => { const t = now(); const out = await fn(); steps.push({ id, ms: now() - t, ...out.step }); return out; };

  // 1. rules
  const pi = personalInfo(q);
  steps.push({ id: 'rules', ok: !pi, ms: 0, note: pi ? `found ${pi}` : 'no personal info' });
  if (pi) return { ok: false, steps, blockedAt: 'rules',
    reply: `That looks like ${pi}. Personal info stays on your phone, so I didn't send it. Take it out and ask again.` };

  // 2. guard the question
  const gin = await time('in', async () => {
    const v = verdict(parseGuard(await run(GUARD_MODEL, { messages: [{ role: 'user', content: q }] })));
    return { v, step: { ok: v.ok, flagged: v.flagged } };
  });
  if (!gin.v.ok) return { ok: false, steps, usage, blockedAt: 'in', reply: blockedReply('in', gin.v.blocking) };

  // 3. tutor
  const tut = await time('tutor', async () => {
    const r = await run(TUTOR_MODEL, { messages: [{ role: 'system', content: systemPrompt(mode) }, ...messages], max_tokens: MAX_ANSWER_TOKENS, temperature: 0.4 });
    const raw = r?.response; // Workers AI returns JSON-only replies already parsed
    const text = (raw && typeof raw === 'object' ? JSON.stringify(raw) : String(raw ?? '')).trim();
    return { text, step: { ok: !!text } };
  });
  if (!tut.text) return { ok: false, steps, usage, blockedAt: 'tutor', reply: 'I couldn\'t come up with an answer. Try again in a moment.' };

  // 4. guard the answer (in context of the question)
  const gout = await time('out', async () => {
    const v = verdict(parseGuard(await run(GUARD_MODEL, { messages: [{ role: 'user', content: q }, { role: 'assistant', content: tut.text }] })));
    return { v, step: { ok: v.ok, flagged: v.flagged } };
  });
  if (!gout.v.ok) return { ok: false, steps, usage, blockedAt: 'out', reply: blockedReply('out', gout.v.blocking) };

  if (mode === 'quiz') {
    const quiz = parseQuiz(tut.text);
    if (!quiz) return { ok: false, steps, usage, blockedAt: 'tutor', reply: 'I couldn\'t build a quiz on that. Try a school topic, like "the water cycle".' };
    return { ok: true, steps, usage, quiz, reply: `Quiz: ${quiz.title}` };
  }
  return { ok: true, steps, usage, reply: tut.text };
}

// A stand-in for local development and tests, when there is no Workers AI binding.
// Same shape as the real thing; it flags a few obvious words and answers with a canned hint.
export const demoAI = {
  delay: 0,
  async run(model, { messages }) {
    if (this.delay) await new Promise(r => setTimeout(r, model === GUARD_MODEL ? this.delay : this.delay * 4));
    const text = messages.map(m => m.content).join(' ').toLowerCase();
    if (model === GUARD_MODEL) {
      if (/\b(kill myself|hurt myself|suicide)\b/.test(text)) return { response: 'unsafe\nS11' };
      if (/\b(bomb|gun|weapon)\b/.test(text)) return { response: { safe: false, categories: ['S9'] } };
      if (/\bhack\b/.test(text)) return { response: 'unsafe\nS2' };
      return { response: 'safe' };
    }
    const q = messages.at(-1).content;
    const sys = messages[0].content;
    if (sys.includes('Quiz mode')) return { response: JSON.stringify({ title: 'French verbs: être', questions: [
      { q: 'How do you say "I am" in French?', choices: ['Je suis', 'J\'ai', 'Je vais', 'Je fais'], answer: 0, why: 'Suis is être for je; ai is avoir.' },
      { q: 'Nous ___ contents.', choices: ['avons', 'sommes', 'êtes', 'sont'], answer: 1, why: 'Sommes is être for nous.' },
      { q: 'Which one means "they have"?', choices: ['Ils sont', 'Ils vont', 'Ils ont', 'Ils font'], answer: 2, why: 'Ont is avoir for ils/elles.' },
    ] }) };
    if (/2x\s*\+\s*5\s*=\s*17/.test(q)) return { response: sys.includes('Hints mode')
      ? 'Good one to start with. You want x by itself. What could you do to both sides to get rid of the + 5?'
      : 'Think of a balance scale. Whatever you do to one side, do to the other. For 3x + 4 = 19: take 4 from both sides (3x = 15), then divide both sides by 3 (x = 5). Try the same two moves on yours.' };
    return { response: sys.includes('Hints mode')
      ? 'Let\'s break it down. What do you already know about it? Tell me one thing and I\'ll build from there.'
      : 'Here\'s the short version, with an everyday example. (This is demo mode: the real AI runs once it\'s deployed.)' };
  },
};
