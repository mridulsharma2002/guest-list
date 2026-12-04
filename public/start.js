// The 1-minute demo: one question per screen, then your list and the exact steps.
import { APPS } from './apps.js';
import { load, save, DAY_NAMES, fmtTime, fmtDays } from './settings.js';
import { guideHTML } from './guide.js';

const $ = q => document.querySelector(q);
const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const role = { get: () => { try { return localStorage.getItem('guestlist.role'); } catch { return null; } },
  set: v => { try { localStorage.setItem('guestlist.role', v); } catch {} } };

let s = load();
const TIMES = {
  after: { start: '16:00', end: '18:00', label: 'After school', sub: '4 to 6 PM', icon: '🎒' },
  evening: { start: '18:00', end: '20:00', label: 'Evening', sub: '6 to 8 PM', icon: '🌙' },
};
const PICK = ['phone', 'messages', 'ai', 'calculator', 'notes', 'calendar', 'music', 'maps', 'camera', 'transit'];

function ticket() {
  const ins = APPS.filter(a => s.apps.includes(a.id));
  const outs = APPS.filter(a => !s.apps.includes(a.id) && a.group === 'fun');
  return `<div class="ticket small"><div class="th"><b>GUEST LIST</b><span>${esc(fmtDays(s.days))} · ${fmtTime(s.start)} to ${fmtTime(s.end)}</span></div>
    <ul>${ins.map(a => `<li><span class="ck" aria-hidden="true">✓</span><span aria-hidden="true">${a.icon}</span>${esc(a.name)}</li>`).join('') || '<li class="muted">Nobody yet</li>'}</ul>
    ${outs.length ? `<p class="out">Waiting outside: ${outs.slice(0, 3).map(a => `<s>${esc(a.name)}</s>`).join(', ')}${outs.length > 3 ? ` and ${outs.length - 3} more` : ''}</p>` : ''}</div>`;
}

const opt = (attrs, icon, label, sub, pressed) =>
  `<button type="button" ${attrs} aria-pressed="${!!pressed}"><i aria-hidden="true">${icon}</i><div>${label}<span>${sub}</span></div></button>`;

const STEPS = [
  { // 0: who
    html: () => `<span class="kicker">Question 1 of 4</span><h1>Who's setting this up?</h1>
      <p class="lede">There's no account. This just picks the right words for you.</p>
      <div class="big-opts">
        ${opt('data-role="student"', '🎒', 'Student', 'Setting up my own phone', role.get() === 'student')}
        ${opt('data-role="parent"', '👪', 'Parent', 'Setting up my kid\'s phone', role.get() === 'parent')}
        ${opt('data-role="teacher"', '🍎', 'Teacher', 'Helping my class agree on a list', role.get() === 'teacher')}
      </div>`,
    ready: () => !!role.get(),
  },
  { // 1: when
    html: () => {
      const which = Object.keys(TIMES).find(k => TIMES[k].start === s.start && TIMES[k].end === s.end) || 'custom';
      return `<span class="kicker">Question 2 of 4</span><h1>When is homework time?</h1>
      <p class="lede">At school, nothing gets in: Policy 311 keeps phones put away. This is for home.</p>
      <div class="big-opts">
        ${Object.entries(TIMES).map(([k, t]) => opt(`data-time="${k}"`, t.icon, t.label, t.sub, which === k)).join('')}
        ${opt('data-time="custom"', '⏱️', 'Pick my own', 'Choose the hours and days', which === 'custom')}
      </div>
      <div class="custom ${which === 'custom' ? '' : 'hidden'}" id="custom">
        <div class="row" style="margin-bottom:10px"><label class="field">From<input type="time" id="start" value="${s.start}"></label><label class="field">Until<input type="time" id="end" value="${s.end}"></label></div>
      </div>
      <p class="muted" style="margin:18px 0 8px;font-size:14px">Which days?</p>
      <div class="chips">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" class="chip day" data-day="${d}" aria-pressed="${s.days.includes(d)}">${DAY_NAMES[d]}</button>`).join('')}</div>`;
    },
    ready: () => s.days.length && s.start !== s.end,
  },
  { // 2: who gets in
    html: () => `<span class="kicker">Question 3 of 4</span><h1>Who gets in?</h1>
      <p class="lede">Tap the apps that should work during homework time. Everything else waits.</p>
      <div id="tk">${ticket()}</div>
      <div class="chips big">${APPS.filter(a => PICK.includes(a.id)).map(a => `<button type="button" class="chip" data-app="${a.id}" aria-pressed="${s.apps.includes(a.id)}"><span aria-hidden="true">${a.icon}</span>${esc(a.name)}</button>`).join('')}</div>`,
    ready: () => true,
  },
  { // 3: phone
    html: () => `<span class="kicker">Question 4 of 4</span><h1>Which phone?</h1>
      <p class="lede">So the steps match the right settings.</p>
      <div class="big-opts">
        ${opt('data-phone="iphone"', '📱', 'iPhone', 'Uses Screen Time', s.phone === 'iphone')}
        ${opt('data-phone="android"', '🤖', 'Android', 'Uses Digital Wellbeing and Family Link', s.phone === 'android')}
      </div>`,
    ready: () => true,
  },
  { // 4: done
    html: () => `<span class="kicker">Done</span><h1>Here's your list</h1>
      ${ticket()}
      <h2 style="font-size:19px;margin:6px 0 0">Now set it on the ${s.phone === 'android' ? 'Android' : 'iPhone'}</h2>
      <p class="muted" style="margin:4px 0 0;font-size:14px">${role.get() === 'parent' ? 'You keep the passcode, so the list sticks.' : 'A parent sets the passcode, or you do. Either way the list sticks.'}</p>
      <div class="guide-box">${guideHTML(s)}</div>
      <details class="tech" style="margin-top:14px"><summary>Add one person to call on the focus screen</summary>
        <div class="row" style="margin-top:10px;flex-wrap:nowrap">
          <label class="field" style="flex:1"><span>Name</span><input type="text" id="cname" placeholder="Mom" maxlength="24" autocomplete="off" value="${esc(s.contact.name)}"></label>
          <label class="field" style="flex:1.3"><span>Number</span><input type="tel" id="cnum" placeholder="506 555 0100" maxlength="20" autocomplete="off" value="${esc(s.contact.number)}"></label>
        </div>
        <p class="muted" style="font-size:13px;margin:6px 0 0">Stays on this device.</p>
      </details>
      <div class="done-actions">
        <a class="btn accent" href="focus.html">Open the focus screen</a>
        <a class="btn ghost" href="ask.html">Try Study Buddy</a>
      </div>`,
    ready: () => true,
  },
];

const TEACHER = () => `<span class="kicker">For teachers</span><h1>Start a class vote</h1>
  <p class="lede">You can't change anyone's phone, and you don't need to. A vote lets students and parents each pick the homework apps. You'll see what everyone agrees on, and families set it up at home.</p>
  <div class="done-actions"><a class="btn accent" href="vote.html">Start a class vote</a>
  <button type="button" class="btn ghost" data-go="1">See the family steps anyway</button></div>`;

let i = 0, teacherView = false;
function render() {
  $('#prog').style.width = `${((teacherView ? 1 : i + 1) / STEPS.length) * 100}%`;
  $('#back').style.visibility = i === 0 && !teacherView ? 'hidden' : 'visible';
  $('#body').innerHTML = teacherView ? TEACHER() : STEPS[i].html();
  $('#body').style.animation = 'none'; void $('#body').offsetWidth; $('#body').style.animation = '';
  const last = i === STEPS.length - 1;
  $('#foot').innerHTML = teacherView || last ? '' : `<button type="button" class="btn accent" id="next" ${STEPS[i].ready() ? '' : 'disabled'}>${i === STEPS.length - 2 ? 'Show my list' : 'Next'}</button>`;
  window.scrollTo(0, 0);
}
const refresh = () => { save(s); const n = $('#next'); if (n) n.disabled = !STEPS[i].ready(); const tk = $('#tk'); if (tk) tk.innerHTML = ticket(); };

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'next') { i++; return render(); }
  if (b.id === 'back') { if (teacherView) teacherView = false; else i = Math.max(0, i - 1); return render(); }
  if (b.dataset.go) { teacherView = false; i = Number(b.dataset.go); return render(); }
  if (b.dataset.role) { role.set(b.dataset.role); if (b.dataset.role === 'teacher') { teacherView = true; return render(); } i = 1; return render(); }
  if (b.dataset.time) {
    if (b.dataset.time !== 'custom') Object.assign(s, { start: TIMES[b.dataset.time].start, end: TIMES[b.dataset.time].end });
    document.querySelectorAll('[data-time]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    $('#custom').classList.toggle('hidden', b.dataset.time !== 'custom');
    return refresh();
  }
  if (b.dataset.day) { const d = Number(b.dataset.day); s.days = s.days.includes(d) ? s.days.filter(x => x !== d) : [...s.days, d]; b.setAttribute('aria-pressed', String(s.days.includes(d))); return refresh(); }
  if (b.dataset.app) { const a = b.dataset.app; s.apps = s.apps.includes(a) ? s.apps.filter(x => x !== a) : [...s.apps, a]; b.setAttribute('aria-pressed', String(s.apps.includes(a))); return refresh(); }
  if (b.dataset.phone) { s.phone = b.dataset.phone; save(s); i++; return render(); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'start' || e.target.id === 'end') { s[e.target.id] = e.target.value; refresh(); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'cname') { s.contact.name = e.target.value.trim().slice(0, 24); save(s); }
  if (e.target.id === 'cnum') { s.contact.number = e.target.value.replace(/[^\d+()\-\s]/g, '').slice(0, 20); save(s); }
});

s.preset = 'homework'; save(s);
render();
