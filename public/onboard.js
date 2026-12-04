// First-visit walkthrough: the idea, who decides, who you are, then your three steps.
const $ = s => document.querySelector(s);
const KEY = 'guestlist.role';
const get = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const set = v => { try { localStorage.setItem(KEY, v); } catch { /* fine, it just asks again next time */ } };

const ROLES = {
  student: {
    icon: '🎒', name: 'Student', sub: 'I want to get homework done, faster',
    steps: [
      ['Write your homework list', 'Pick your homework hours and the few apps you need. Or join your class vote.'],
      ['Lock it in', 'Follow the steps for your phone. Ask a parent to set the Screen Time passcode, or set it yourself.'],
      ['Make review a game', 'Open Study Buddy and tap Quiz me: 3 questions, points for speed, and a daily streak.'],
    ],
    cta: ['Write my list', '#setup'],
  },
  parent: {
    icon: '👪', name: 'Parent', sub: 'I want homework time without the scrolling',
    steps: [
      ['Agree on homework hours', 'Sit down with your kid and pick the hours and apps together. Kids push back less on rules they helped write.'],
      ['Set it up on their phone', 'Follow the steps for iPhone or Android. You keep the Screen Time passcode, so the list sticks.'],
      ['School day is covered', 'Policy 311 keeps phones put away at school. Ask your school how to reach your kid during the day.'],
    ],
    cta: ['Write the list', '#setup'],
  },
  teacher: {
    icon: '🍎', name: 'Teacher', sub: 'I want my class to actually study at home',
    steps: [
      ['Start a class vote', 'Students and parents each pick which apps should work during homework time. You get a 6-letter code.'],
      ['Share the agreed list', 'The page shows what every group agrees on. Families set it up on their own phones.'],
      ['Use Study Buddy for review', 'Hints, not answers, and quick quizzes. No sign-in, no social media, so it fits Policy 311 on school computers.'],
    ],
    cta: ['Start a class vote', 'vote.html'],
  },
};

const screens = [
  () => `
    <h2 id="obTitle">School is phone-free now</h2>
    <p>In New Brunswick, <b>Policy 311</b> keeps phones silent and put away all school day, lunch included. K to 8 since September, high school from February 1.</p>
    <p>Guest List helps with the other half: <b>homework time</b>. The minister said support from parents at home will make the biggest difference.</p>
    <button type="button" class="btn accent" data-next>Next</button>`,
  () => `
    <h2 id="obTitle">A guest list, not a ban</h2>
    <p>Your phone already has a setting that lets only a few apps work during set hours. You pick the guests. Guest List shows you exactly where the setting is.</p>
    <div class="door" aria-hidden="true">
      <div class="in"><b>HOMEWORK TIME</b>🤖 Study Buddy<br>🧮 Calculator<br>📝 Notes<br>💬 Texts</div>
      <div class="out"><b>WAITS TILL 8:00</b><s>🎵 TikTok</s><br><s>📸 Instagram</s><br><s>🎮 Games</s><br><s>▶️ YouTube</s></div>
    </div>
    <button type="button" class="btn accent" data-next>Next</button>`,
  () => `
    <h2 id="obTitle">So who decides?</h2>
    <p><b>At school, the school.</b> At home, <b>whoever holds the phone's Screen Time passcode</b>: usually a parent, or a student doing it for themselves. A class vote helps everyone agree first.</p>
    ${document.querySelector('.flow')?.outerHTML || ''}
    <button type="button" class="btn accent" data-next>Next</button>`,
  () => `
    <h2 id="obTitle">Who are you?</h2>
    <p>You'll get just your steps.</p>
    <div class="roles">${Object.entries(ROLES).map(([id, r]) =>
      `<button type="button" data-role="${id}"><i aria-hidden="true">${r.icon}</i><div>${r.name}<span>${r.sub}</span></div></button>`).join('')}</div>`,
  () => {
    const r = ROLES[get()] || ROLES.student;
    return `
    <h2 id="obTitle">${r.icon} Your 3 steps</h2>
    <ol class="steps">${r.steps.map(([b, t]) => `<li><div><b>${b}</b><span>${t}</span></div></li>`).join('')}</ol>
    <a class="btn accent" href="${r.cta[1]}" data-done>${r.cta[0]}</a>`;
  },
];
const ROLE_SCREEN = screens.length - 1;

let i = 0;
function show(n) {
  i = n;
  $('#obDots').innerHTML = screens.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('');
  $('#obBody').innerHTML = screens[i]();
  $('#ob').classList.remove('hidden');
  $('#obBody').querySelector('button,a')?.focus({ preventScroll: true });
}
function close() { $('#ob').classList.add('hidden'); if (!get()) set('skipped'); renderYou(); }

function renderYou() {
  const r = ROLES[get()];
  $('#you').classList.toggle('hidden', !r);
  if (r) $('#you').innerHTML = `${r.icon} You're a <b>${r.name.toLowerCase()}</b>. <button type="button" class="link" id="obRole" style="padding:0">See your steps</button>`;
}

$('#ob').addEventListener('click', e => {
  if (e.target === $('#ob')) return close();
  const t = e.target.closest('[data-next],[data-role],[data-done]');
  if (!t) return;
  if (t.dataset.role) { set(t.dataset.role); renderYou(); return show(ROLE_SCREEN); }
  if ('done' in t.dataset) return close();
  show(i + 1);
});
$('#obSkip').addEventListener('click', close);
$('#obOpen').addEventListener('click', () => show(0));
document.addEventListener('click', e => { if (e.target.id === 'obRole') show(ROLE_SCREEN); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#ob').classList.contains('hidden')) close(); });

renderYou();
if (!get() && !location.hash) show(0);
