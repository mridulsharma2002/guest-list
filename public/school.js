import { APPS } from './apps.js';
import { load, isOn, nextChange, fmtTime, DAY_NAMES } from './settings.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const s = load();
const isApple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);

// Only a few apps can be opened from a web page. The rest are listed as "also allowed".
const LINKS = {
  messages: { href: 'sms:', sub: 'Open Messages' },
  maps: { href: isApple ? 'maps://' : 'geo:0,0?q=', sub: isApple ? 'Open Apple Maps' : 'Open Maps' },
  ai: { href: 'ask.html', sub: 'Moderated AI tutor', name: 'Study Buddy' },
};

function renderButtons() {
  const tiles = [];
  const num = (s.contact.number || '').replace(/[^\d+]/g, '');
  if (num.length >= 3 && s.apps.includes('phone')) {
    tiles.push(`<a class="big contact" href="tel:${esc(num)}"><span class="i" aria-hidden="true">📞</span><span>Call ${esc(s.contact.name || 'my person')}<small>${esc(s.contact.number)}</small></span></a>`);
  }
  for (const id of ['messages', 'maps', 'ai']) {
    if (!s.apps.includes(id)) continue;
    const a = APPS.find(x => x.id === id);
    tiles.push(`<a class="big${id === 'ai' ? ' ai' : ''}" href="${LINKS[id].href}"><span class="i" aria-hidden="true">${a.icon}</span><span>${esc(LINKS[id].name || a.name)}<small>${LINKS[id].sub}</small></span></a>`);
  }
  $('#grid').innerHTML = tiles.join('');
  if (!tiles.length) $('#grid').outerHTML = `<p class="empty">No buttons yet. <a href="./#setup">Add Texts, Maps or a person to call</a>.</p>`;
  const rest = APPS.filter(a => s.apps.includes(a.id) && !LINKS[a.id] && a.id !== 'phone').map(a => a.name);
  $('#also').textContent = rest.length ? `Also on your guest list: ${rest.join(', ')}.` : '';
}

function dayLabel(d, now) {
  const tomorrow = new Date(now); tomorrow.setDate(now.getDate() + 1);
  if (d.toDateString() === now.toDateString()) return '';
  if (d.toDateString() === tomorrow.toDateString()) return 'tomorrow ';
  return DAY_NAMES[d.getDay()] + ' ';
}

function tick() {
  const now = new Date();
  const on = isOn(s, now);
  $('#root').classList.toggle('on', on);
  $('#time').textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, '');
  $('#date').textContent = now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  $('#state').textContent = on ? 'School mode' : 'Free time';
  const next = nextChange(s, now);
  $('#until').textContent = !next ? 'School mode has no hours set.'
    : on ? `Until ${fmtTime(next)}`
    : `School mode starts ${dayLabel(next, now)}at ${fmtTime(next)}`;
}

// Press and hold to call 911, so a pocket tap can't do it.
const HOLD_MS = 2000;
let t0 = 0, raf = 0;
function holdStart(e) {
  e.preventDefault();
  t0 = performance.now();
  const step = () => {
    const p = Math.min(1, (performance.now() - t0) / HOLD_MS);
    $('#fill').style.transform = `scaleX(${p})`;
    if (p >= 1) { holdEnd(); $('#sosText').textContent = 'Calling 911…'; location.href = 'tel:911'; return; }
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}
function holdEnd() {
  cancelAnimationFrame(raf);
  $('#fill').style.transform = 'scaleX(0)';
}
const sos = $('#sos');
sos.addEventListener('pointerdown', holdStart);
['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => sos.addEventListener(ev, holdEnd));
sos.addEventListener('contextmenu', e => e.preventDefault());
sos.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) holdStart(e); });
sos.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') holdEnd(); });

renderButtons();
tick();
setInterval(tick, 1000);
