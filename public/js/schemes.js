const $ = id => document.getElementById(id);
const form = $('wizard'), steps = [...form.querySelectorAll('fieldset')], results = $('results');
let step = 0;

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

function show(i, focus = true) {
  step = i;
  steps.forEach((f, n) => { f.hidden = n !== i; });
  form.querySelectorAll('.bar i').forEach((b, n) => b.classList.toggle('on', n <= i));
  $('step').textContent = `Question ${i + 1} of 4`;
  $('back').hidden = i === 0;
  $('next').textContent = i === 3 ? 'Show my schemes' : 'Next';
  $('wizard-error').textContent = '';
  if (focus) $('step').focus({ preventScroll: true });
}

const card = s => `<article class="scheme">
  <div><p class="kind">${esc(s.type)}</p><h3>${esc(s.name)}</h3><p>${esc(s.summary)}</p>
    <p class="why">Fits your goal of ${esc(s.matchedGoals.join(' and '))}.</p></div>
  <div><h4>Who can join</h4><ul>${s.eligibility.map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>
  <div><h4>What it costs</h4><p>${esc(s.cost)}</p><h4>The catch</h4><p>${esc(s.catch)}</p>
    <a href="${esc(s.link)}" target="_blank" rel="noopener">Open the official site</a></div>
</article>`;

function showResults(out) {
  const n = out.matches.length;
  const date = new Date(`${out.checkedOn}T00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  results.innerHTML = `<h2>${n ? `${n} ${n === 1 ? 'option fits' : 'options fit'} your answers` : 'Nothing in our list fits those answers'}</h2>
    <p>${n ? 'You don’t need all of them.' : 'Try choosing another goal.'} Rules change, so confirm on the official site. This list was last reviewed on ${date}.</p>
    ${out.matches.map(card).join('')}
    ${out.ruledOut.length ? `<div class="ruled"><h3>You may hear about these, but they don’t fit</h3><ul>${out.ruledOut.map(r => `<li><b>${esc(r.name)}.</b> ${esc(r.reason)}</li>`).join('')}</ul></div>` : ''}`;
  results.hidden = false;
  results.focus({ preventScroll: true });
  results.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

async function submit() {
  const data = new FormData(form), next = $('next');
  next.disabled = true;
  next.textContent = 'Checking…';
  try {
    const res = await fetch('/api/schemes/match', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ work: data.get('work'), age: data.get('age'), goals: data.getAll('goals'), income: data.get('income') }),
    });
    const out = await res.json();
    if (!res.ok) throw new Error(out.error);
    showResults(out);
  } catch (err) {
    $('wizard-error').textContent = err instanceof TypeError ? 'We could not reach the server. Check your connection and try again.' : err.message;
  } finally {
    next.disabled = false;
    next.textContent = 'Show my schemes';
  }
}

form.addEventListener('submit', e => {
  e.preventDefault();
  if (!steps[step].querySelector(':checked')) {
    $('wizard-error').textContent = step === 2 ? 'Pick at least one.' : 'Pick the closest answer.';
  } else if (step < 3) show(step + 1);
  else submit();
});
// Old results would no longer match changed answers.
form.addEventListener('change', () => { $('wizard-error').textContent = ''; results.hidden = true; });
$('back').addEventListener('click', () => show(step - 1));
show(0, false);
