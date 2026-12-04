// Study Buddy chat. The conversation lives only in this page: reload and it's gone.
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const STEPS = [
  { id: 'rules', label: 'Privacy' },
  { id: 'in', label: 'Question' },
  { id: 'tutor', label: 'Tutor' },
  { id: 'out', label: 'Answer' },
];
const CATS = { S1: 'violence', S2: 'crime', S3: 'sexual crime', S4: 'child safety', S5: 'defamation', S6: 'advice', S7: 'privacy',
  S8: 'copyright', S9: 'weapons', S10: 'hate', S11: 'self-harm', S12: 'sexual content', S13: 'elections', S14: 'code' };

let mode = 'hint', busy = false;
const STARTERS = {
  chat: ['Help me start: solve 2x + 5 = 17', 'Why did the Acadians get expelled in 1755?', 'Explain photosynthesis like I\'m 12', 'What\'s the difference between weather and climate?'],
  quiz: ['French verbs: être and avoir', 'The water cycle', 'Canadian Confederation', 'Solving linear equations'],
};
function renderStarters() {
  const list = mode === 'quiz' ? STARTERS.quiz : STARTERS.chat;
  $('#starters').innerHTML = list.map(t => `<button type="button">${esc(t)}</button>`).join('');
  $('#q').placeholder = mode === 'quiz' ? 'Pick a topic to be quizzed on…' : 'Ask anything for class…';
}

// ---------- quiz: a tiny Kahoot-style round, 3 questions, points for right + fast ----------
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const dayKey = (d = new Date()) => d.toLocaleDateString('en-CA');
function streak() {
  const s = store.get('guestlist.streak', { last: '', n: 0 });
  const y = new Date(); y.setDate(y.getDate() - 1);
  return s.last === dayKey() || s.last === dayKey(y) ? s : { last: s.last, n: 0 };
}
function bumpStreak() {
  const s = streak();
  if (s.last === dayKey()) return s;
  const n = { last: dayKey(), n: s.n + 1 };
  store.set('guestlist.streak', n);
  return n;
}
function renderStreak() {
  const s = streak();
  $('#streak').classList.toggle('hidden', !s.n);
  $('#streak').textContent = s.n ? `🔥 ${s.n}-day quiz streak${s.last === dayKey() ? '' : '. Do one today to keep it.'}` : '';
}

function playQuiz(quiz) {
  const box = document.createElement('div');
  box.className = 'quiz';
  $('#log').append(box);
  let i = 0, score = 0, right = 0, t0 = 0;
  const step = () => {
    if (i >= quiz.questions.length) return end();
    const q = quiz.questions[i];
    box.innerHTML = `<div class="qh"><span>${esc(quiz.title.toUpperCase())}</span><span>${i + 1} / ${quiz.questions.length}</span></div>
      <div class="bar2"><i style="width:${(i / quiz.questions.length) * 100}%"></i></div>
      <h3>${esc(q.q)}</h3><div class="opts">${q.choices.map((c, j) => `<button type="button" data-j="${j}">${esc(c)}</button>`).join('')}</div>`;
    t0 = performance.now();
    box.querySelector('.opts').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const j = Number(b.dataset.j), ok = j === q.answer;
      const pts = ok ? 100 + Math.max(0, Math.round(50 - (performance.now() - t0) / 200)) : 0;
      score += pts; right += ok;
      box.querySelectorAll('.opts button').forEach((x, k) => { x.disabled = true; if (k === q.answer) x.classList.add('right'); else if (k === j) x.classList.add('wrong'); });
      box.insertAdjacentHTML('beforeend', `<p class="why">${ok ? `<span class="pts">+${pts}</span> ` : '<b>Not quite.</b> '}${esc(q.why)}</p>
        <div class="row"><button type="button" class="btn accent" data-next>${i + 1 < quiz.questions.length ? 'Next' : 'See score'}</button></div>`);
      box.querySelector('[data-next]').addEventListener('click', () => { i++; step(); });
    }, { once: true });
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  const end = () => {
    const s = bumpStreak();
    const best = Math.max(store.get('guestlist.best', 0), score); store.set('guestlist.best', best);
    box.innerHTML = `<div class="end"><div class="qh" style="justify-content:center">${esc(quiz.title.toUpperCase())}</div>
      <div class="big">${score}</div><div>${right} of ${quiz.questions.length} right${score >= best && score ? ' · new best!' : ` · best ${best}`}</div>
      <p class="why">🔥 ${s.n}-day streak</p>
      <div class="row"><button type="button" class="btn ghost" data-again>Another round</button></div></div>`;
    box.querySelector('[data-again]').addEventListener('click', () => send(quiz.title));
    renderStreak();
  };
  step();
}
const history = [];

function bubble(cls, text) {
  const d = document.createElement('div');
  d.className = 'msg ' + cls;
  d.textContent = text;
  $('#log').append(d);
  return d;
}

function checksRow() {
  const row = document.createElement('div');
  row.className = 'checks';
  row.innerHTML = STEPS.map(s => `<span class="ck" data-s="${s.id}"><i>·</i>${s.label}</span>`).join('');
  $('#log').append(row);
  return row;
}

// While we wait, light the steps up in order so you can see the pipeline working.
function animate(row) {
  let i = 0;
  const set = () => row.querySelectorAll('.ck').forEach((el, j) => {
    el.className = 'ck' + (j < i ? ' ok' : j === i ? ' run' : '');
    el.querySelector('i').textContent = j < i ? '✓' : j === i ? '◌' : '·';
  });
  set();
  const t = setInterval(() => { if (i < 2) { i++; set(); } }, 450);
  return () => clearInterval(t);
}

function finish(row, res) {
  const by = Object.fromEntries((res.steps || []).map(s => [s.id, s]));
  row.querySelectorAll('.ck').forEach(el => {
    const s = by[el.dataset.s];
    const label = STEPS.find(x => x.id === el.dataset.s).label;
    if (!s) { el.className = 'ck skip'; el.innerHTML = `<i>·</i>${label}`; return; }
    const flag = s.flagged?.length ? ` (${s.flagged.map(c => CATS[c] || c).join(', ')})` : '';
    const time = el.dataset.s === 'tutor' && s.ms ? ` ${(s.ms / 1000).toFixed(1)}s` : '';
    el.className = 'ck ' + (s.ok ? 'ok' : 'no');
    el.innerHTML = `<i>${s.ok ? '✓' : '✕'}</i>${esc(label + time + flag)}`;
    el.title = s.note || '';
  });
}

async function send(text) {
  text = text.trim();
  if (!text || busy) return;
  busy = true;
  $('#starters').classList.add('hidden');
  bubble('me', text);
  history.push({ role: 'user', content: text });
  $('#q').value = ''; sync();
  const row = checksRow();
  const stop = animate(row);
  row.scrollIntoView({ behavior: 'smooth', block: 'end' });
  let res;
  try {
    const r = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode, messages: history }) });
    res = await r.json().catch(() => ({ error: 'Something went wrong' }));
    if (!r.ok) res = { error: res.error || 'Something went wrong' };
  } catch { res = { error: 'No connection. Try again.' }; }
  stop();
  if (res.error) {
    row.remove();
    bubble('ai stop', res.error);
    history.pop();
  } else {
    if (res.blockedAt === 'budget') row.remove(); else finish(row, res);
    const b = bubble('ai' + (res.ok ? '' : ' stop'), res.reply);
    if (row.isConnected) row.before(b);
    if (res.ok && res.quiz) { b.remove(); playQuiz(res.quiz); history.pop(); }
    else if (res.ok) history.push({ role: 'assistant', content: res.reply });
    else history.pop(); // a stopped question doesn't stay in the conversation
    if (res.demo) $('#demo').classList.remove('hidden');
  }
  busy = false; sync();
  window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
}

function sync() {
  const q = $('#q');
  q.style.height = 'auto';
  q.style.height = Math.min(q.scrollHeight, 120) + 'px';
  $('#send').disabled = busy || !q.value.trim();
  $('#count').textContent = q.value.length > 450 ? `${q.value.length}/600` : '';
}

$('#q').addEventListener('input', sync);
$('#q').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send($('#q').value); } });
$('#form').addEventListener('submit', e => { e.preventDefault(); send($('#q').value); });
$('#starters').addEventListener('click', e => { const b = e.target.closest('button'); if (b) send(b.textContent); });
$('#modes').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  mode = b.dataset.mode;
  $('#modes').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  renderStarters();
  if (!busy) $('#starters').classList.remove('hidden');
});
renderStarters();
renderStreak();
sync();
