// Your school-mode settings. Kept only in this browser (localStorage); nothing is sent anywhere.
import { APPS, APP_IDS } from './apps.js';

const KEY = 'guestlist.settings.v1';
export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Two starting points. New Brunswick's Policy 311 makes the school day phone-free, so the school
// preset lets nothing in (the phone sits silent in the classroom's designated area). Homework time
// is where families set the rules, so that's the default.
export const PRESETS = {
  homework: { start: '18:00', end: '20:00', days: [0, 1, 2, 3, 4], apps: ['phone', 'messages', 'calculator', 'notes', 'ai'] },
  school: { start: '08:30', end: '15:00', days: [1, 2, 3, 4, 5], apps: [] },
};

export const DEFAULTS = {
  preset: 'homework',
  ...PRESETS.homework,
  phone: /android/i.test(globalThis.navigator?.userAgent || '') ? 'android' : 'iphone',
  contact: { name: '', number: '' },
};

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!s) return structuredClone(DEFAULTS);
    return {
      ...structuredClone(DEFAULTS), ...s,
      apps: (s.apps || DEFAULTS.apps).filter(a => APP_IDS.has(a)),
      contact: { ...DEFAULTS.contact, ...(s.contact || {}) },
    };
  } catch { return structuredClone(DEFAULTS); }
}

export function save(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: settings just won't stick */ }
}

const mins = hhmm => { const [h, m] = String(hhmm).split(':').map(Number); return h * 60 + m; };

// Is focus mode on at this moment? Handles windows that cross midnight (e.g. 22:00 to 07:00).
export function isOn(s, now = new Date()) {
  const a = mins(s.start), b = mins(s.end), t = now.getHours() * 60 + now.getMinutes();
  if (a === b) return false;
  if (a < b) return s.days.includes(now.getDay()) && t >= a && t < b;
  // overnight: the window belongs to the day it started on
  if (t >= a) return s.days.includes(now.getDay());
  if (t < b) return s.days.includes((now.getDay() + 6) % 7);
  return false;
}

// When does the current state flip? Walks forward minute by minute (at most 8 days).
export function nextChange(s, now = new Date()) {
  const on = isOn(s, now);
  const d = new Date(now); d.setSeconds(0, 0);
  for (let i = 0; i < 8 * 24 * 60; i++) {
    d.setMinutes(d.getMinutes() + 1);
    if (isOn(s, d) !== on) return d;
  }
  return null;
}

export function fmtTime(hhmmOrDate) {
  let d = hhmmOrDate;
  if (!(d instanceof Date)) {
    const [h, m] = String(hhmmOrDate).split(':').map(Number);
    d = new Date(); d.setHours(h, m, 0, 0);
  }
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function fmtDays(days) {
  const set = [...new Set(days)].sort((a, b) => a - b);
  if (set.length === 7) return 'every day';
  // Mon-first order so "Mon to Sat" reads naturally; Sunday goes last.
  const order = set.map(d => (d + 6) % 7).sort((a, b) => a - b);
  const contiguous = order.every((d, i) => i === 0 || d === order[i - 1] + 1);
  const name = i => DAY_NAMES[(i + 1) % 7];
  if (contiguous && order.length >= 3) return `${name(order[0])} to ${name(order.at(-1))}`;
  // School nights (Sun to Thu) wrap past Sunday, so check Sunday-first order too.
  const sunFirst = set.every((d, i) => i === 0 || d === set[i - 1] + 1);
  if (sunFirst && set.length >= 3) return `${DAY_NAMES[set[0]]} to ${DAY_NAMES[set.at(-1)]}`;
  return order.map(name).join(', ');
}
