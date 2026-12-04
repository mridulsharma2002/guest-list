import { APPS } from './apps.js';
import { load, save, DAY_NAMES, fmtTime, fmtDays, PRESETS } from './settings.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let s = load();

// What each app is called in Settings, per phone.
const NAMES = {
  iphone: { phone: 'Phone', messages: 'Messages', maps: 'Maps', clock: 'Clock', calculator: 'Calculator', camera: 'Camera',
    calendar: 'Calendar', notes: 'Notes', transit: 'Wallet (or your bus app)', weather: 'Weather', music: 'Music or Spotify',
    browser: 'Safari', youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram', snapchat: 'Snapchat', games: 'your games', ai: 'your AI app' },
  android: { phone: 'Phone', messages: 'Messages', maps: 'Maps', clock: 'Clock', calculator: 'Calculator', camera: 'Camera',
    calendar: 'Calendar', notes: 'Keep Notes', transit: 'Wallet (or your bus app)', weather: 'Weather', music: 'YouTube Music or Spotify',
    browser: 'Chrome', youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram', snapchat: 'Snapchat', games: 'your games', ai: 'your AI app' },
};

function chip(label, pressed, attrs) {
  return `<button type="button" class="chip" aria-pressed="${pressed}" ${attrs}>${label}</button>`;
}

const PRESET_NOTES = {
  homework: 'The evening block for homework. Study Buddy, a calculator and notes get in; everything else waits until you\'re done.',
  school: 'Policy 311: phones stay silent in a designated area all day, so nothing gets in. 911 still works on every phone.',
};

function renderInputs() {
  document.querySelectorAll('[data-preset]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.preset === s.preset)));
  $('#presetNote').textContent = PRESET_NOTES[s.preset] || '';
  $('#start').value = s.start;
  $('#end').value = s.end;
  $('#days').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => chip(DAY_NAMES[d], s.days.includes(d), `data-day="${d}"`).replace('class="chip"', 'class="chip day"')).join('');
  $('#apps').innerHTML = APPS.map(a => chip(`<span aria-hidden="true">${a.icon}</span>${esc(a.name)}`, s.apps.includes(a.id), `data-app="${a.id}"`)).join('');
  document.querySelectorAll('[data-phone]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.phone === s.phone)));
  $('#cname').value = s.contact.name;
  $('#cnum').value = s.contact.number;
}

const P = t => `<span class="path">${t}</span>`;
const list = ids => {
  const names = ids.map(id => `<b>${esc(NAMES[s.phone][id])}</b>`);
  if (names.length <= 1) return names.join('');
  return names.slice(0, -1).join(', ') + ' and ' + names.at(-1);
};

function iphoneSteps(allowed, others) {
  return `
  <ol>
    <li>Open ${P('Settings → Screen Time')}. If it's off, tap <b>App &amp; Website Activity</b> and turn it on.</li>
    <li>Tap <b>Downtime</b> and turn on <b>Scheduled</b>. ${s.days.length === 7 ? '' : `Choose <b>Customize Days</b> and keep only ${esc(fmtDays(s.days))}. `}Set it from <b>${fmtTime(s.start)}</b> to <b>${fmtTime(s.end)}</b>.</li>
    <li>Go back and tap <b>Always Allowed</b>. Tap the green <b>+</b> next to ${list(allowed.filter(a => a !== 'phone')) || 'nothing else'}. ${allowed.includes('phone') ? 'Phone is always allowed already.' : ''} Remove anything else that's in the allowed list.</li>
    <li><b>Make it stick.</b> Tap ${P('Lock Screen Time Settings')} and let someone you trust type the passcode. Then open <b>Downtime</b> again and turn on <b>Block at Downtime</b>. Without a passcode, Downtime is just a reminder you can tap past.</li>
  </ol>
  <p class="note"><b>Optional, for notifications:</b> ${P('Settings → Focus → + → Custom')}, call it School, and under <b>Allow Notifications</b> pick the same apps. Add a schedule for the same hours. Focus only quiets notifications, it doesn't lock apps, so use it on top of Downtime.</p>`;
}

function androidSteps(allowed, others) {
  return `
  <ol>
    <li>Open ${P('Settings → Digital Wellbeing &amp; parental controls → Focus mode')}.</li>
    <li>Android works the other way round: you pick the apps to <b>pause</b>. Pick everything that's <b>not</b> on your list${others.length ? `, like ${list(others.slice(0, 5))}` : ''}. Leave ${list(allowed)} unticked.</li>
    <li>Tap <b>Set a schedule</b>. Set it from <b>${fmtTime(s.start)}</b> to <b>${fmtTime(s.end)}</b> on ${esc(fmtDays(s.days))}.</li>
    <li><b>Make it stick.</b> Anyone can tap "Take a break" on Focus mode. For a real lock, a parent sets it up in <b>Google Family Link</b>: <b>Downtime</b> for the hours, then ${P('App limits → Always allowed')} for ${list(allowed)}.</li>
  </ol>
  <p class="note">On a Samsung, look for <b>Focus mode</b> under Digital Wellbeing, or ${P('Settings → Modes and Routines')}. Names move around between models.</p>`;
}

function renderGuide() {
  const allowed = APPS.filter(a => s.apps.includes(a.id)).map(a => a.id);
  const others = APPS.filter(a => !s.apps.includes(a.id)).sort((a, b) => (b.group === 'fun') - (a.group === 'fun')).map(a => a.id);
  const okTime = s.start && s.end && s.start !== s.end && s.days.length;
  const phoneName = s.phone === 'iphone' ? 'iPhone' : 'Android';
  $('#guide').innerHTML = `
    <h2>Your steps for ${phoneName}</h2>
    <p class="muted" style="margin:0">Focus mode ${okTime ? `runs <b style="color:var(--ink)">${esc(fmtDays(s.days))}, ${fmtTime(s.start)} to ${fmtTime(s.end)}</b>` : '<b style="color:var(--no)">needs a start time, an end time and at least one day</b>'}.
    ${allowed.length ? `${allowed.length} app${allowed.length > 1 ? 's' : ''} on the guest list.` : '<b style="color:var(--no)">Nothing is on the guest list yet.</b>'}</p>
    ${!allowed.includes('phone') && s.preset !== 'school' ? '<p class="note warn">Phone isn\'t on your list. Emergency calls still work on every phone, but you won\'t be able to call anyone else.</p>' : ''}
    ${s.phone === 'iphone' ? iphoneSteps(allowed, others) : androidSteps(allowed, others)}
    <h3 style="margin-top:18px">Then put the focus screen on your Home Screen</h3>
    <p style="margin:4px 0 14px">Open the focus screen, then ${s.phone === 'iphone' ? `tap ${P('Share → Add to Home Screen')} in Safari` : `tap ${P('⋮ → Add to Home screen')} in Chrome`}. It shows a big clock and only your allowed buttons.</p>
    <div class="row"><a class="btn accent" href="focus.html">Open the focus screen</a><a class="btn ghost" href="ask.html">Try Study Buddy</a></div>`;
}

function renderTicket() {
  const t = $('#ticket'); if (!t) return;
  const ins = APPS.filter(a => s.apps.includes(a.id));
  const outs = APPS.filter(a => !s.apps.includes(a.id) && a.group === 'fun');
  const okTime = s.start && s.end && s.start !== s.end && s.days.length;
  t.innerHTML = `<div class="th"><b>GUEST LIST</b><span>${okTime ? `${esc(fmtDays(s.days))} · ${fmtTime(s.start)} to ${fmtTime(s.end)}` : 'No hours yet'}</span></div>
    <ul>${ins.map(a => `<li><span class="ck" aria-hidden="true">✓</span><span aria-hidden="true">${a.icon}</span>${esc(a.name)}</li>`).join('') || '<li class="muted">Nobody yet. Tap to add.</li>'}</ul>
    ${outs.length ? `<p class="out">Waiting outside: ${outs.slice(0, 4).map(a => `<s>${esc(a.name)}</s>`).join(', ')}${outs.length > 4 ? ` and ${outs.length - 4} more` : ''}</p>` : ''}
    <span class="edit">edit ↓</span>`;
}

function update() { save(s); renderGuide(); renderTicket(); }

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.day) {
    const d = Number(b.dataset.day);
    s.days = s.days.includes(d) ? s.days.filter(x => x !== d) : [...s.days, d].sort();
    b.setAttribute('aria-pressed', String(s.days.includes(d)));
  } else if (b.dataset.app) {
    const a = b.dataset.app;
    s.apps = s.apps.includes(a) ? s.apps.filter(x => x !== a) : [...s.apps, a];
    b.setAttribute('aria-pressed', String(s.apps.includes(a)));
  } else if (b.dataset.preset) {
    s = { ...s, ...structuredClone(PRESETS[b.dataset.preset]), preset: b.dataset.preset };
    renderInputs();
  } else if (b.dataset.phone) {
    s.phone = b.dataset.phone;
    document.querySelectorAll('[data-phone]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  } else return;
  update();
});
$('#start').addEventListener('change', e => { s.start = e.target.value; update(); });
$('#end').addEventListener('change', e => { s.end = e.target.value; update(); });
$('#cname').addEventListener('input', e => { s.contact.name = e.target.value.trim().slice(0, 24); save(s); });
$('#cnum').addEventListener('input', e => { s.contact.number = e.target.value.replace(/[^\d+()\-\s]/g, '').slice(0, 20); save(s); });

renderInputs();
renderGuide();
renderTicket();
