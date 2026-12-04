// A clickable sketch of what a homework-time guest list could look like on a phone.
// It's a mockup: nothing here touches a real phone.
const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const APPS = [
  { id: 'phone', name: 'Phone', ch: 'P', c: '#2f7a4a', on: true },
  { id: 'texts', name: 'Texts', ch: 'T', c: '#2f6f9a', on: true },
  { id: 'calc', name: 'Calculator', ch: '±', c: '#4a463f', on: true },
  { id: 'notes', name: 'Notes', ch: 'N', c: '#b7791f', on: true },
  { id: 'buddy', name: 'Study Buddy', ch: '?', c: '#c2410c', on: true },
  { id: 'tiktok', name: 'TikTok', ch: '♪', c: '#23211d', on: false },
  { id: 'insta', name: 'Instagram', ch: '◎', c: '#9d3a6b', on: false },
  { id: 'youtube', name: 'YouTube', ch: '▶', c: '#b42318', on: false },
  { id: 'games', name: 'Games', ch: '◆', c: '#5b4bb7', on: false },
];

const QUIZ = { q: '2x + 5 = 17. What is x?', c: ['5', '6', '11', '12'], a: 1 };

export function mockup(root) {
  const apps = APPS.map(a => ({ ...a }));
  let screen = 'home', asked = new Set(), toastT = 0;

  const icon = a => `<button type="button" class="ic ${a.on ? '' : 'off'}" data-app="${a.id}" aria-label="${esc(a.name)}${a.on ? '' : ' (waiting)'}">
      <i style="background:${a.on ? a.c : 'transparent'};${a.on ? '' : `color:${a.c};border-color:${a.c}`}">${a.ch}</i><span>${esc(a.name)}</span></button>`;

  const screens = {
    home: () => `<div class="sb"><span>6:41</span><span>●●● ▮</span></div>
      <div class="clock">6:41</div>
      <div class="pill">Homework time · until 8:00 PM</div>
      <p class="lbl">Allowed during homework</p>
      <div class="grid">${apps.filter(a => a.on).map(icon).join('')}</div>
      <p class="lbl">Waiting until 8:00</p>
      <div class="grid">${apps.filter(a => !a.on).map(icon).join('') || '<p class="none">Nothing. Everything is on the list.</p>'}</div>
      <button type="button" class="link" data-go="setup">🔒 Edit the list</button>`,

    wait: a => `<div class="sb"><span>6:41</span><span>●●● ▮</span></div>
      <div class="sheet">
        <i class="big" style="color:${a.c};border-color:${a.c}">${a.ch}</i>
        <h4>${esc(a.name)} can wait</h4>
        <p>It's homework time. ${esc(a.name)} is back at 8:00 PM.</p>
        ${asked.has(a.id) ? '<p class="sent">Asked Mom for 15 minutes. You\'ll get a text if she says yes.</p>'
          : `<button type="button" class="mb" data-ask="${a.id}">Ask for 15 minutes</button>`}
        <button type="button" class="mb ghost" data-go="buddy">Study Buddy instead?</button>
        <button type="button" class="link" data-go="home">Back</button>
      </div>`,

    buddy: () => `<div class="sb"><span>6:42</span><span>●●● ▮</span></div>
      <div class="top"><button type="button" class="link" data-go="home">‹ Home</button><b>Study Buddy</b><span></span></div>
      <div class="chat">
        <p class="me">I don't get 2x + 5 = 17</p>
        <p class="ai">You want x by itself. What could you do to both sides to get rid of the + 5?</p>
        <p class="me">take away 5? so 2x = 12</p>
        <p class="ai">Yes! One more step. What gets x alone now?</p>
      </div>
      <button type="button" class="mb" data-go="quiz">Quiz me (3 questions)</button>`,

    quiz: () => `<div class="sb"><span>6:44</span><span>●●● ▮</span></div>
      <div class="top"><button type="button" class="link" data-go="buddy">‹ Back</button><b>Quiz · 1 of 3</b><span class="streak">🔥 4 days</span></div>
      <div class="qz"><div class="tm"><i></i></div><h4>${QUIZ.q}</h4>
      <div class="ch">${QUIZ.c.map((c, k) => `<button type="button" data-pick="${k}">${c}</button>`).join('')}</div><p class="why"></p></div>`,

    setup: () => `<div class="sb"><span>6:45</span><span>●●● ▮</span></div>
      <div class="top"><button type="button" class="link" data-go="home">‹ Done</button><b>Allowed list</b><span></span></div>
      <p class="who">🔒 Unlocked with the parent passcode</p>
      <div class="when"><span>School nights</span><b>6:00 to 8:00 PM</b></div>
      <ul class="tg">${apps.map(a => `<li><span><i style="background:${a.c}">${a.ch}</i>${esc(a.name)}</span>
        <button type="button" class="sw ${a.on ? 'on' : ''}" data-toggle="${a.id}" aria-pressed="${a.on}" aria-label="${esc(a.name)} on the guest list"></button></li>`).join('')}</ul>
      <p class="hint2">At school, the list is empty. Phones stay away.</p>`,
  };

  function go(name, arg) {
    screen = name;
    const s = root.querySelector('.scr');
    s.innerHTML = name === 'wait' ? screens.wait(arg) : screens[name]();
    s.classList.remove('in'); void s.offsetWidth; s.classList.add('in');
    if (name === 'quiz') requestAnimationFrame(() => requestAnimationFrame(() => s.querySelector('.tm i')?.classList.add('run')));
  }
  function toast(t) {
    const el = root.querySelector('.toast'); el.textContent = t; el.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 1800);
  }

  root.innerHTML = `<div class="phone"><div class="notch"></div><div class="scr in"></div><div class="toast"></div></div>`;
  go('home');

  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.go) return go(b.dataset.go);
    if (b.dataset.app) {
      const a = apps.find(x => x.id === b.dataset.app);
      if (a.id === 'buddy') return go('buddy');
      if (a.on) return toast(`${a.name} opens like normal`);
      return go('wait', a);
    }
    if (b.dataset.ask) { asked.add(b.dataset.ask); toast('Sent to Mom'); return go('wait', apps.find(x => x.id === b.dataset.ask)); }
    if (b.dataset.toggle) {
      const a = apps.find(x => x.id === b.dataset.toggle); a.on = !a.on;
      b.classList.toggle('on', a.on); b.setAttribute('aria-pressed', String(a.on));
      return toast(a.on ? `${a.name} is allowed` : `${a.name} waits till 8`);
    }
    if (b.dataset.pick !== undefined) {
      const k = Number(b.dataset.pick), ok = k === QUIZ.a;
      root.querySelectorAll('[data-pick]').forEach(x => { x.disabled = true; if (Number(x.dataset.pick) === QUIZ.a) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      root.querySelector('.tm i').classList.add('stop');
      root.querySelector('.why').textContent = ok ? '+170 points. 12 ÷ 2 = 6.' : 'Close! 2x = 12, so x = 6.';
    }
  });
}

document.querySelectorAll('[data-mockup]').forEach(mockup);
