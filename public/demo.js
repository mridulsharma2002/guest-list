// The 60-second tour: one experiment per screen. The figures themselves live in explainer.js.
const steps = [...document.querySelectorAll('.step')];
const dots = document.getElementById('dots');
const next = document.getElementById('next');
const back = document.getElementById('back');
const LABELS = { intro: 'Start', block: 'Next', numbers: 'Next', allow: 'Next', ai: 'Next', app: 'Finish', end: 'Read the full story' };
let i = 0, timer = 0;

dots.innerHTML = steps.map(() => '<i></i>').join('');

function show(n) {
  i = Math.max(0, Math.min(steps.length - 1, n));
  clearTimeout(timer);
  steps.forEach((s, k) => s.classList.toggle('on', k === i));
  [...dots.children].forEach((d, k) => d.classList.toggle('on', k <= i));
  const step = steps[i];
  next.textContent = LABELS[step.dataset.step];
  back.style.display = i === 0 ? 'none' : '';
  window.scrollTo(0, 0);
  // Start the game by itself, then show the takeaway once it's had time to sink in.
  const gate = step.querySelector('.gate');
  const take = step.querySelector('.takeaway');
  if (take) take.classList.remove('show');
  if (gate) {
    timer = setTimeout(() => {
      gate.querySelector('[data-play]').click();
      timer = setTimeout(() => { take?.classList.add('show'); take?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, Number(gate.dataset.len) * 0.6);
    }, 700);
  }
}

next.addEventListener('click', () => {
  if (steps[i].dataset.step === 'end') { location.href = './'; return; }
  show(i + 1);
});
back.addEventListener('click', () => show(i - 1));
show(0);
