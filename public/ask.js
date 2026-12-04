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
    finish(row, res);
    const b = bubble('ai' + (res.ok ? '' : ' stop'), res.reply);
    row.before(b);
    if (res.ok) history.push({ role: 'assistant', content: res.reply });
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
});
sync();
