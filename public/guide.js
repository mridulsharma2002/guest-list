// The exact phone steps for a guest list. Shared by the demo and anything else that needs them.
import { APPS } from './apps.js';
import { fmtTime, fmtDays } from './settings.js';

const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let s; // the settings being described (set by guideHTML)

// What each app is called in Settings, per phone.
const NAMES = {
  iphone: { phone: 'Phone', messages: 'Messages', maps: 'Maps', clock: 'Clock', calculator: 'Calculator', camera: 'Camera',
    calendar: 'Calendar', notes: 'Notes', transit: 'Wallet (or your bus app)', weather: 'Weather', music: 'Music or Spotify',
    browser: 'Safari', youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram', snapchat: 'Snapchat', games: 'your games', ai: 'Safari (Study Buddy runs in it)' },
  android: { phone: 'Phone', messages: 'Messages', maps: 'Maps', clock: 'Clock', calculator: 'Calculator', camera: 'Camera',
    calendar: 'Calendar', notes: 'Keep Notes', transit: 'Wallet (or your bus app)', weather: 'Weather', music: 'YouTube Music or Spotify',
    browser: 'Chrome', youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram', snapchat: 'Snapchat', games: 'your games', ai: 'Chrome (Study Buddy runs in it)' },
};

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
  <p class="note"><b>Optional, for notifications:</b> ${P('Settings → Focus → + → Custom')}, call it Homework, and under <b>Allow Notifications</b> pick the same apps. Add a schedule for the same hours. Focus only quiets notifications, it doesn't lock apps, so use it on top of Downtime.</p>`;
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


export function guideHTML(settings) {
  s = settings;
  const allowed = APPS.filter(a => s.apps.includes(a.id)).map(a => a.id);
  const others = APPS.filter(a => !s.apps.includes(a.id)).sort((a, b) => (b.group === 'fun') - (a.group === 'fun')).map(a => a.id);
  const web = !allowed.includes('ai') ? '' : s.phone === 'android'
    ? `<p class="note"><b>Study Buddy only, not the whole web:</b> in Family Link, open ${P('Controls → Content restrictions → Google Chrome')} and choose <b>Only allow approved sites</b>, then add <b>guestlist.mridulmerges.ca</b>.</p>`
    : `<p class="note"><b>Study Buddy only, not the whole web:</b> ${P('Screen Time → Content &amp; Privacy Restrictions → App Store, Media, Web &amp; Games → Web Content')}, choose <b>Allowed Websites Only</b>, and add <b>guestlist.mridulmerges.ca</b>.</p>`;
  return (s.phone === 'android' ? androidSteps(allowed, others) : iphoneSteps(allowed, others)) + web;
}
