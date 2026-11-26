// Pure poll logic, kept apart from the Durable Object so it can be tested in plain Node.
import { APP_IDS, ROLE_IDS } from '../public/apps.js';

export const MAX_VOTERS = 5000;
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L

export function newCode(rand = crypto.getRandomValues.bind(crypto)) {
  const bytes = rand(new Uint8Array(6));
  let s = '';
  for (const b of bytes) s += CODE_ALPHABET[b % CODE_ALPHABET.length];
  return s;
}

export function normCode(code) {
  const c = String(code || '').toUpperCase();
  return /^[A-HJKMNP-Z2-9]{6}$/.test(c) ? c : null;
}

export function cleanTitle(t) {
  const s = String(t ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim();
  return s.slice(0, 60) || 'What should be on the list?';
}

// Returns { ok, vote } or { ok: false, error }.
export function checkVote(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Bad request' };
  const voter = String(body.voter || '');
  if (!/^[a-z0-9-]{8,40}$/.test(voter)) return { ok: false, error: 'Bad voter id' };
  if (!ROLE_IDS.has(body.role)) return { ok: false, error: 'Pick student, parent or teacher' };
  if (!Array.isArray(body.apps) || body.apps.length > APP_IDS.size) return { ok: false, error: 'Bad app list' };
  const apps = [...new Set(body.apps)].filter(a => APP_IDS.has(a)).sort();
  if (apps.length !== new Set(body.apps).size) return { ok: false, error: 'Unknown app' };
  return { ok: true, vote: { voter, role: body.role, apps } };
}

// votes: [{ role, apps: [...] }]. Returns per-role counts plus the apps every role agrees on.
export function tally(votes) {
  const roles = {};
  for (const r of ROLE_IDS) roles[r] = { n: 0, apps: {} };
  for (const v of votes) {
    const r = roles[v.role];
    if (!r) continue;
    r.n++;
    for (const a of v.apps) r.apps[a] = (r.apps[a] || 0) + 1;
  }
  const present = [...ROLE_IDS].filter(r => roles[r].n > 0);
  const agreed = [];
  if (present.length >= 2) {
    for (const a of APP_IDS) {
      if (present.every(r => (roles[r].apps[a] || 0) / roles[r].n > 0.5)) agreed.push(a);
    }
  }
  return { total: votes.length, roles, agreed, rolesVoted: present.length };
}
