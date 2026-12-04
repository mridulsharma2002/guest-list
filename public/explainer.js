// The interactive figures on the explainer page. No framework: each figure is a small function.
import { guideHTML } from './guide.js';
import { DEFAULTS } from './settings.js';

const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- Figs 1 and 2: the gate ----------
// New copies of the game keep showing up over time, like they did in real life.
const MIRRORS = ['coolmathgames.com', 'crackedcoolmathgames.com', 'coolmath-unblocked.io', 'cmg66.github.io',
  'coolmathgames.school-proxy.net', 'unblocked-games-77.org', 'coolmath.surge.sh', 'totally-not-games.net'];
const WORK = ['khanacademy.org', 'docs.google.com', 'Calculator', 'Notes'];

function gate(root) {
  const mode = root.dataset.mode; // 'block' or 'allow'
  const track = root.querySelector('.track');
  const listEl = root.querySelector('[data-list]');
  const play = root.querySelector('[data-play]');
  const result = root.querySelector('.result');
  const list = new Set(mode === 'block' ? ['coolmathgames.com'] : WORK);
  const n = { games: 0, work: 0, blocked: 1, stopped: 0 };
  let sprites = [], running = false, last = 0, t0 = 0, nextAt = 0, lane = 0, raf = 0;
  const LEN = Number(root.dataset.len) || (mode === 'block' ? 20000 : 14000);

  const drawList = () => { listEl.innerHTML = [...list].map(d => `<code>${esc(d)}</code>`).join(''); };
  const count = () => root.querySelectorAll('[data-k]').forEach(el => { el.textContent = n[el.dataset.k]; });
  const flash = line => {
    const el = root.querySelector(`[data-line="${line}"]`); const chk = root.querySelector('[data-line="check"]');
    [chk, el].forEach(x => { x.classList.remove('hit'); void x.offsetWidth; x.classList.add('hit'); setTimeout(() => x.classList.remove('hit'), 450); });
  };
  drawList(); count();

  function spawn(name, kind, mine) {
    const el = document.createElement('span');
    el.className = 's' + (kind === 'work' ? ' work' : '') + (mine ? ' mine' : '');
    el.textContent = name;
    track.append(el);
    const w = el.offsetWidth;
    const sp = { el, name, kind, x: -w, y: 30 + (lane++ % 4) * 48, w, state: 'fly' };
    if (mode === 'block' && list.has(name)) el.classList.add('marked');
    if (mode === 'block' && kind === 'game') el.addEventListener('pointerdown', () => {
      if (sp.state !== 'fly' || list.has(name)) return;
      list.add(name); n.blocked = list.size; drawList(); count();
      sprites.forEach(o => { if (o.name === name && o.state === 'fly') o.el.classList.add('marked'); });
    });
    sprites.push(sp); place(sp);
    if (!running) start(true);
  }
  const place = sp => { sp.el.style.transform = `translate(${sp.x}px,${sp.y}px)`; };

  function pick(t) {
    if (Math.random() < 0.3) return [WORK[Math.floor(Math.random() * WORK.length)], 'work'];
    // The newest mirror shows up most, older ones still come back sometimes.
    const known = Math.min(MIRRORS.length, 1 + Math.floor(t / 2400));
    const i = Math.random() < 0.55 ? known - 1 : Math.floor(Math.random() * known);
    return [MIRRORS[i], 'game'];
  }

  function frame(now) {
    const dt = Math.min(50, now - last); last = now;
    const W = track.clientWidth, wall = W * 0.66, speed = W / (still ? 2.2 : 4.2);
    const t = now - t0;
    if (playing && t < LEN && now >= nextAt) {
      const [name, kind] = pick(t); spawn(name, kind);
      nextAt = now + Math.max(520, 1250 - t / 25);
    }
    for (const sp of sprites) {
      if (sp.state === 'gone') continue;
      if (sp.state === 'stop') continue;
      sp.x += speed * dt / 1000;
      if (sp.state === 'fly' && sp.x + sp.w >= wall) {
        const allowed = mode === 'block' ? !list.has(sp.name) : list.has(sp.name);
        if (allowed) { sp.state = 'pass'; sp.el.classList.add('yes'); flash('yes'); n[sp.kind === 'work' ? 'work' : 'games']++; count(); }
        else { sp.state = 'stop'; sp.el.classList.add('no'); sp.x = wall - sp.el.offsetWidth - 3; flash('no'); n.stopped++; count(); setTimeout(() => { sp.el.remove(); sp.state = 'gone'; }, 1500); }
      }
      if (sp.state === 'pass' && sp.x > W) { sp.state = 'gone'; sp.el.remove(); }
      place(sp);
    }
    sprites = sprites.filter(s => s.state !== 'gone');
    if ((playing && t < LEN) || sprites.length) raf = requestAnimationFrame(frame);
    else stop();
  }

  let playing = false;
  function start(quiet) {
    running = true; last = performance.now();
    if (!quiet) { playing = true; t0 = last; nextAt = last; play.disabled = true; if (result) result.textContent = ''; }
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    if (!playing) return;
    playing = false; play.disabled = false; play.textContent = 'Play again';
    if (result && mode === 'block') {
      const missed = MIRRORS.filter(m => !list.has(m)).length;
      result.textContent = n.games
        ? `${n.games} games got through, and you blocked ${list.size} sites. There were still ${missed} copies you never saw. A block list only stops what you've already seen.`
        : `Nothing got through. Impressive! But in real life, nobody is watching every site all day. Someone has to see each new copy first.`;
    }
  }
  play.addEventListener('click', () => {
    if (mode === 'block') { list.clear(); list.add('coolmathgames.com'); }
    n.games = 0; n.work = 0; n.stopped = 0; n.blocked = list.size; drawList(); count(); start(false);
  });
  root.querySelector('[data-sneak]')?.addEventListener('submit', e => {
    e.preventDefault();
    const input = e.target.querySelector('input');
    const name = input.value.trim().replace(/\s+/g, '-').slice(0, 28);
    if (!name) return;
    input.value = '';
    spawn(name, list.has(name) ? 'work' : 'game', true);
  });
}

// ---------- Fig 3: a quick quiz round ----------
const QUIZ = [
  { q: 'Water turning into vapour is called…', c: ['Condensation', 'Evaporation', 'Precipitation', 'Runoff'], a: 1, why: 'Heat from the sun turns liquid water into vapour.' },
  { q: 'Clouds form when vapour…', c: ['Cools and condenses', 'Heats up', 'Freezes the ocean', 'Turns into oxygen'], a: 0, why: 'Cooler air can hold less vapour, so it condenses into droplets.' },
  { q: 'Rain, snow and hail are all…', c: ['Evaporation', 'Transpiration', 'Precipitation', 'Infiltration'], a: 2, why: 'Anything that falls from clouds is precipitation.' },
];
const SECS = 10;

function quiz(root) {
  let i = 0, score = 0, timer = 0, began = 0;
  const best = () => { try { return Number(localStorage.getItem('guestlist.best')) || 0; } catch { return 0; } };
  const setBest = v => { try { localStorage.setItem('guestlist.best', String(v)); } catch {} };

  function show() {
    const x = QUIZ[i];
    root.innerHTML = `<div class="top2"><span>Question ${i + 1} of 3</span><span>${score} pts</span></div>
      <div class="bar"><i></i></div><h3>${esc(x.q)}</h3>
      <div class="ch">${x.c.map((c, k) => `<button type="button" data-k="${k}">${esc(c)}</button>`).join('')}</div><p class="why"></p>`;
    const bar = root.querySelector('.bar i');
    began = performance.now();
    if (!still) { bar.style.transition = `transform ${SECS}s linear`; requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transform = 'scaleX(0)'; })); }
    clearTimeout(timer); timer = setTimeout(() => answer(-1), SECS * 1000);
  }
  function answer(k) {
    clearTimeout(timer);
    const x = QUIZ[i];
    const left = Math.max(0, SECS - (performance.now() - began) / 1000);
    const btns = root.querySelectorAll('.ch button');
    btns.forEach(b => { b.disabled = true; const n = Number(b.dataset.k); if (n === x.a) b.classList.add('right'); else if (n === k) b.classList.add('wrong'); });
    const bar = root.querySelector('.bar i'); const w = getComputedStyle(bar).transform; bar.style.transition = 'none'; bar.style.transform = w;
    const pts = k === x.a ? 100 + Math.round(left * 10) : 0;
    score += pts;
    root.querySelector('.why').textContent = (k === x.a ? `+${pts}. ` : k === -1 ? 'Time! ' : 'Not quite. ') + x.why;
    root.querySelector('.top2 span:last-child').textContent = `${score} pts`;
    setTimeout(() => { i++; i < QUIZ.length ? show() : done(); }, 1500);
  }
  function done() {
    const prev = best(); if (score > prev) setBest(score);
    root.innerHTML = `<div class="pts">${score} pts</div>
      <p class="why">${score > prev && prev ? `New best! Your last best was ${prev}.` : prev && score <= prev ? `Your best is ${prev}. Want to beat it?` : 'That\'s your score to beat.'}
      That little "one more go" feeling is the whole point.</p>
      <button type="button" class="btn" data-start>Play again</button>`;
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-start')) { i = 0; score = 0; show(); }
    else if (b.dataset.k !== undefined && !b.disabled) answer(Number(b.dataset.k));
  });
}

// ---------- Fig 4: the AI checks, live ----------
const CATS = { S1: 'violence', S2: 'crime', S3: 'sexual crime', S4: 'child safety', S5: 'defamation', S6: 'advice', S7: 'privacy',
  S8: 'copyright', S9: 'weapons', S10: 'hate', S11: 'self-harm', S12: 'sexual content', S13: 'elections', S14: 'code' };

function pipe(root) {
  const stages = [...root.querySelectorAll('.stages li')];
  const reply = root.querySelector('.reply');
  const form = root.querySelector('[data-ask]');
  let busy = false;

  async function send(q) {
    q = q.trim(); if (!q || busy) return;
    busy = true; form.querySelector('button').disabled = true;
    reply.innerHTML = `<p>“${esc(q)}”</p>`; reply.firstChild.style.borderLeftColor = 'var(--rule)';
    stages.forEach(s => { s.className = ''; const sp = s.querySelector('span'); sp.dataset.orig ??= sp.textContent; sp.textContent = sp.dataset.orig; });
    // While we wait, walk a light through the stages so you can see the order.
    let k = 0, waiting = true;
    const walk = (async () => { while (waiting) { stages.forEach((s, j) => s.classList.toggle('on', j === k % stages.length)); k++; await sleep(420); } })();
    let res;
    try {
      const r = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'hint', messages: [{ role: 'user', content: q }] }) });
      res = await r.json().catch(() => ({ error: 'Something went wrong. Try again.' }));
      if (!r.ok && !res.error) res.error = 'Something went wrong. Try again.';
    } catch { res = { error: 'No connection. Try again.' }; }
    waiting = false; await walk;
    stages.forEach(s => s.classList.remove('on'));

    if (res.error || res.blockedAt === 'budget') {
      reply.innerHTML = `<p class="stop">${esc(res.error || res.reply)}</p>`;
    } else {
      const by = Object.fromEntries((res.steps || []).map(s => [s.id, s]));
      for (const s of stages) {
        const st = by[s.dataset.s];
        s.classList.add('on'); await sleep(still ? 0 : 380); s.classList.remove('on');
        if (!st) { s.classList.add('skip'); continue; }
        s.classList.add(st.ok ? 'ok' : 'no');
        const span = s.querySelector('span');
        if (!st.ok && s.dataset.s !== 'tutor') span.textContent = s.dataset.s === 'rules' ? 'Stopped here. No AI ever saw it.' : 'Stopped here.';
        if (st.ok && st.flagged?.length) span.textContent = `Allowed, flagged as ${st.flagged.map(c => CATS[c] || c).join(', ')}.`;
      }
      reply.innerHTML = `<p class="${res.ok ? '' : 'stop'}">${esc(res.reply || '')}</p>`;
      reply.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'nearest' });
    }
    busy = false; form.querySelector('button').disabled = false;
  }
  root.querySelectorAll('.try').forEach(b => b.addEventListener('click', () => send(b.textContent)));
  form.addEventListener('submit', e => { e.preventDefault(); const i = form.querySelector('input'); send(i.value); i.value = ''; });
}

// ---------- phone steps ----------
function guides() {
  document.querySelectorAll('[data-guide]').forEach(el => {
    el.innerHTML = guideHTML({ ...structuredClone(DEFAULTS), apps: DEFAULTS.apps.filter(a => a !== 'ai'), phone: el.dataset.guide });
  });
}

// Bars grow and numbers count up the first time they scroll into view.
const seen = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  seen.unobserve(e.target);
  e.target.classList.add('seen');
  e.target.querySelectorAll('[data-count]').forEach(el => {
    const to = Number(el.dataset.count), [, pre, suffix] = el.textContent.match(/^([^\d]*)[\d.]+(.*)$/) || ['', '', ''], t0 = performance.now();
    if (still) return;
    const tick = now => { const k = Math.min(1, (now - t0) / 1000); el.textContent = pre + Math.round(to * (1 - (1 - k) ** 3)) + suffix; if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
}), { threshold: 0.4 });
document.querySelectorAll('[data-bars], .nums').forEach(el => seen.observe(el));
document.querySelectorAll('.gate').forEach(gate);
document.querySelectorAll('[data-quiz]').forEach(quiz);
document.querySelectorAll('[data-pipe]').forEach(pipe);
guides();
