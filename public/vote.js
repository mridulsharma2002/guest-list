import { APPS, ROLES, appById } from './apps.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const show = id => ['start', 'poll', 'missing'].forEach(x => $('#' + x).classList.toggle('hidden', x !== id));

function voterId() {
  try {
    let v = localStorage.getItem('guestlist.voter');
    if (!v) { v = crypto.randomUUID(); localStorage.setItem('guestlist.voter', v); }
    return v;
  } catch { return (window.__voter ||= crypto.randomUUID()); }
}

async function api(path, body) {
  const r = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
  const data = await r.json().catch(() => ({ error: 'Something went wrong' }));
  if (!r.ok) throw Object.assign(new Error(data.error || 'Something went wrong'), { status: r.status });
  return data;
}

const code = (new URLSearchParams(location.search).get('c') || '').toUpperCase();
const me = { role: null, apps: new Set() };
let voted = false, timer = 0;

// ---------- start screen ----------
if (!code) {
  show('start');
  $('#create').addEventListener('click', async () => {
    $('#create').disabled = true; $('#createErr').textContent = '';
    try {
      const r = await api('polls', { title: $('#title').value });
      location.href = 'vote.html?c=' + r.code;
    } catch (e) { $('#createErr').textContent = e.message; $('#create').disabled = false; }
  });
  const join = () => { const c = $('#join').value.trim().toUpperCase(); if (c) location.href = 'vote.html?c=' + encodeURIComponent(c); };
  $('#joinBtn').addEventListener('click', join);
  $('#join').addEventListener('keydown', e => { if (e.key === 'Enter') join(); });
} else {
  openPoll();
}

// ---------- poll screen ----------
function renderBallot() {
  $('#roles').innerHTML = ROLES.map(r => `<button type="button" data-role="${r.id}" aria-pressed="${me.role === r.id}">${r.name}</button>`).join('');
  $('#apps').innerHTML = APPS.map(a => `<button type="button" class="chip" data-app="${a.id}" aria-pressed="${me.apps.has(a.id)}"><span aria-hidden="true">${a.icon}</span>${esc(a.name)}</button>`).join('');
  $('#send').disabled = !me.role;
  $('#send').textContent = voted ? 'Update my list' : 'Send my list';
  $('#ballotH').textContent = voted ? 'Your list (you can change it)' : 'Your list';
}

function renderResults(r) {
  const roles = ROLES.filter(x => r.roles[x.id].n > 0);
  const counts = ROLES.map(x => `${r.roles[x.id].n} ${x.name.toLowerCase()}${r.roles[x.id].n === 1 ? '' : 's'}`).join(' · ');
  $('#rsum').textContent = r.total ? `${r.total} vote${r.total === 1 ? '' : 's'}: ${counts}` : 'No votes yet. Be the first, then share the link.';

  const agreed = new Set(r.agreed);
  $('#agreeBox').innerHTML = r.rolesVoted >= 2
    ? `<div class="agree" style="margin-top:14px"><b>Everyone agrees on:</b> ${r.agreed.length ? r.agreed.map(id => `${appById(id).icon} ${esc(appById(id).name)}`).join(', ') : 'nothing yet. That\'s the conversation to have.'}<div class="muted" style="font-size:13px;margin-top:4px">More than half of every group that voted wants it in.</div></div>`
    : r.total ? '<p class="note">Once a second group votes (say, parents as well as students), this shows the apps everyone agrees on.</p>' : '';

  if (!r.total) { $('#rows').innerHTML = ''; return; }
  const share = (role, id) => r.roles[role].n ? (r.roles[role].apps[id] || 0) / r.roles[role].n : 0;
  const avg = id => roles.reduce((t, x) => t + share(x.id, id), 0) / Math.max(1, roles.length);
  const order = [...APPS].sort((a, b) => avg(b.id) - avg(a.id));
  const picked = order.filter(a => avg(a.id) > 0), nobody = order.filter(a => avg(a.id) === 0);
  $('#rows').innerHTML = picked.map(a => `
    <div class="r">
      <div class="lab"><span aria-hidden="true">${a.icon}</span>${esc(a.name)}${agreed.has(a.id) ? '<span class="tick">agreed</span>' : ''}</div>
      <div class="bars">${roles.map(x => {
        const p = Math.round(share(x.id, a.id) * 100);
        return `<div class="bar ${x.id}"><span>${x.name}s</span><span class="track"><i style="width:${p}%"></i></span><span class="num">${p}%</span></div>`;
      }).join('')}</div>
    </div>`).join('') + (nobody.length ? `<p class="muted" style="font-size:14px;margin:4px 0 0"><b>Nobody picked:</b> ${nobody.map(a => esc(a.name)).join(', ')}</p>` : '');
}

async function refresh() {
  const r = await api(`polls/${encodeURIComponent(code)}?voter=${voterId()}`);
  renderResults(r);
  return r;
}

async function openPoll() {
  let r;
  try { r = await refresh(); } catch (e) { show(e.status === 404 ? 'missing' : 'start'); if (e.status !== 404) $('#createErr').textContent = e.message; return; }
  show('poll');
  document.title = r.title + ' · Vote on the List';
  $('#ptitle').textContent = r.title;
  $('#pcode').textContent = r.code;
  if (r.mine) { voted = true; me.role = r.mine.role; me.apps = new Set(r.mine.apps); }
  renderBallot();

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.role) { me.role = b.dataset.role; renderBallot(); }
    else if (b.dataset.app) { const a = b.dataset.app; me.apps.has(a) ? me.apps.delete(a) : me.apps.add(a); b.setAttribute('aria-pressed', String(me.apps.has(a))); }
  });

  $('#send').addEventListener('click', async () => {
    $('#send').disabled = true; $('#voteErr').textContent = '';
    try {
      const res = await api(`polls/${code}/vote`, { voter: voterId(), role: me.role, apps: [...me.apps] });
      voted = true; renderResults(res); renderBallot();
      $('#sent').textContent = 'Sent. Thanks!';
      setTimeout(() => { $('#sent').textContent = ''; }, 2500);
      $('#results').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    } catch (err) { $('#voteErr').textContent = err.message; }
    $('#send').disabled = !me.role;
  });

  $('#shareBtn').addEventListener('click', async () => {
    const url = `${location.origin}/vote.html?c=${r.code}`;
    const data = { title: r.title, text: 'Which apps should work during homework time? Add your vote:', url };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(url); $('#copied').textContent = 'Link copied'; }
    } catch { /* closed the share sheet */ }
  });

  timer = setInterval(() => { if (!document.hidden) refresh().catch(() => {}); }, 10000);
}
void timer;
