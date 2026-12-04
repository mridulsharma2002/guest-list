// Guest List: static pages, a tiny API for "vote on the list" polls, and a school-safe AI helper.
// Each poll is one Durable Object (SQLite storage). No names, emails or IPs are stored:
// a vote is a random id the browser made, a role and a list of apps.
import { DurableObject } from 'cloudflare:workers';
import { newCode, normCode, cleanTitle, checkVote, tally, MAX_VOTERS } from './poll.js';
import { checkAsk, ask, demoAI } from './ask.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);

    if (url.pathname === '/api/ask' && req.method === 'POST') {
      // Rate limit per visitor, so one person can't run up the bill. Only an IP-keyed counter; nothing is stored.
      if (env.ASK_LIMIT) {
        const { success } = await env.ASK_LIMIT.limit({ key: req.headers.get('cf-connecting-ip') || 'anon' });
        if (!success) return json({ error: 'Slow down a little. Try again in a minute.' }, 429);
      }
      const chk = checkAsk(await req.json().catch(() => null));
      if (!chk.ok) return json({ error: chk.error }, 400);
      const demo = !env.AI;
      try {
        if (demo) demoAI.delay = 250; // feel like the real thing in local dev
        return json({ ...(await ask(env.AI || demoAI, chk)), demo });
      } catch (e) {
        console.error('ask failed', e?.message);
        return json({ error: 'The AI is busy right now. Try again in a moment.' }, 503);
      }
    }

    if (url.pathname === '/api/polls' && req.method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const code = newCode();
      const stub = env.POLL.get(env.POLL.idFromName(code));
      return stub.create(code, cleanTitle(body.title)).then(r => json(r, r.error ? 409 : 201));
    }

    const m = url.pathname.match(/^\/api\/polls\/([^/]+)(\/vote)?$/);
    if (!m) return json({ error: 'Not found' }, 404);
    const code = normCode(m[1]);
    if (!code) return json({ error: 'That code doesn\'t look right' }, 404);
    const stub = env.POLL.get(env.POLL.idFromName(code));

    if (!m[2] && req.method === 'GET') {
      const voter = url.searchParams.get('voter') || '';
      const r = await stub.results(voter);
      return json(r, r.error ? 404 : 200);
    }
    if (m[2] && req.method === 'POST') {
      const body = await req.json().catch(() => null);
      const chk = checkVote(body);
      if (!chk.ok) return json({ error: chk.error }, 400);
      const r = await stub.vote(chk.vote);
      return json(r, r.error ? (r.status || 400) : 200);
    }
    return json({ error: 'Method not allowed' }, 405);
  },
};

export class Poll extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS votes (voter TEXT PRIMARY KEY, role TEXT, apps TEXT, at INTEGER)`);
  }
  meta() {
    const rows = this.sql.exec(`SELECT k, v FROM meta`).toArray();
    return rows.length ? Object.fromEntries(rows.map(r => [r.k, r.v])) : null;
  }
  async create(code, title) {
    if (this.meta()) return { error: 'Code taken, try again' };
    this.sql.exec(`INSERT INTO meta VALUES ('code', ?), ('title', ?), ('created', ?)`, code, title, String(Date.now()));
    return { code, title };
  }
  async results(voter = '') {
    const meta = this.meta();
    if (!meta) return { error: 'No poll with that code' };
    const votes = this.sql.exec(`SELECT voter, role, apps FROM votes`).toArray()
      .map(r => ({ voter: r.voter, role: r.role, apps: JSON.parse(r.apps) }));
    const mine = votes.find(v => v.voter === voter);
    return { code: meta.code, title: meta.title, created: Number(meta.created), ...tally(votes),
      mine: mine ? { role: mine.role, apps: mine.apps } : null };
  }
  async vote({ voter, role, apps }) {
    if (!this.meta()) return { error: 'No poll with that code', status: 404 };
    const exists = this.sql.exec(`SELECT 1 FROM votes WHERE voter = ?`, voter).toArray().length;
    if (!exists) {
      const n = this.sql.exec(`SELECT COUNT(*) AS n FROM votes`).one().n;
      if (n >= MAX_VOTERS) return { error: 'This poll is full', status: 409 };
    }
    this.sql.exec(`INSERT OR REPLACE INTO votes VALUES (?, ?, ?, ?)`, voter, role, JSON.stringify(apps), Date.now());
    return this.results(voter);
  }
}
