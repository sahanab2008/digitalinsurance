import { retirementPlan, lifeCover, rupees } from './finance.js';

const $ = id => document.getElementById(id);
const years = v => `${v} years`;
const perMonth = v => `${rupees(v)} a month`;

const RETIRE = [
  { id: 'age', label: 'Your age now', min: 18, max: 55, step: 1, value: 22, show: years },
  { id: 'retireAge', label: 'Age you want to retire', min: 45, max: 70, step: 1, value: 60, show: years },
  { id: 'monthly', label: 'You save', min: 0, max: 100000, step: 500, value: 5000, show: perMonth },
  { id: 'saved', label: 'Already saved', min: 0, max: 5000000, step: 10000, value: 0, show: rupees },
  { id: 'spend', label: 'You’d live on, at today’s prices', min: 5000, max: 150000, step: 1000, value: 20000, show: perMonth },
  { id: 'inflation', label: 'Prices rise by', min: 2, max: 10, step: 0.5, value: 6, show: v => `${v}% a year` },
];
const COVER = [
  { id: 'famSpend', label: 'Your family spends', min: 5000, max: 200000, step: 1000, value: 25000, show: perMonth },
  { id: 'famYears', label: 'They’d need support for', min: 1, max: 30, step: 1, value: 10, show: v => (v === 1 ? '1 year' : years(v)) },
  { id: 'loans', label: 'Loans to pay off', min: 0, max: 10000000, step: 50000, value: 0, show: rupees },
  { id: 'existing', label: 'Savings and cover you have', min: 0, max: 20000000, step: 50000, value: 200000, show: rupees },
];

function build(form, defs) {
  form.innerHTML = defs.map(d => `<div class="slider"><label for="${d.id}">${d.label}</label><output for="${d.id}" id="${d.id}-out"></output>
    <input type="range" id="${d.id}" min="${d.min}" max="${d.max}" step="${d.step}" value="${d.value}" autocomplete="off"></div>`).join('');
}

function values(defs) {
  return Object.fromEntries(defs.map(d => {
    const el = $(d.id), v = Number(el.value), text = d.show(v);
    $(`${d.id}-out`).textContent = text;
    el.setAttribute('aria-valuetext', text);
    el.style.setProperty('--fill', `${((v - d.min) / (d.max - d.min)) * 100}%`);
    return [d.id, v];
  }));
}
build($('sliders'), RETIRE);
build($('cover-sliders'), COVER);

Chart.defaults.font.family = '"Anek Latin", sans-serif';
Chart.defaults.font.size = 15;
Chart.defaults.color = '#3a1230';

const axisMoney = v => (v >= 1e7 ? `₹${+(v / 1e7).toFixed(1)} cr` : v >= 1e5 ? `₹${+(v / 1e5).toFixed(1)} L` : `₹${v.toLocaleString('en-IN')}`);
const line = (label, colour, extra) => ({ label, data: [], borderColor: colour, borderWidth: 3, pointRadius: 0, tension: 0.2, ...extra });
const chart = new Chart($('chart'), {
  type: 'line',
  data: { labels: [], datasets: [
    line('Your savings', '#d92b1c', { borderWidth: 4, backgroundColor: 'rgba(247,178,200,.45)', fill: 'origin' }),
    line('What you paid in', '#1d6fa3'),
    line('What you need', '#3a1230', { borderDash: [7, 6], tension: 0 }),
  ] },
  options: {
    responsive: true, maintainAspectRatio: false, animation: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor: '#3a1230', padding: 12, displayColors: false, callbacks: { title: t => `At age ${t[0].label}`, label: t => `${t.dataset.label}: ${rupees(t.raw)}` } },
    },
    scales: {
      x: { grid: { display: false }, ticks: { maxTicksLimit: 8, maxRotation: 0 }, title: { display: true, text: 'Your age' } },
      y: { beginAtZero: true, border: { display: false }, grid: { color: '#eedde4' }, ticks: { maxTicksLimit: 6, callback: axisMoney } },
    },
  },
});

function update() {
  // Keep at least five years between now and retirement.
  const earliest = Number($('age').value) + 5;
  if (Number($('retireAge').value) < earliest) $('retireAge').value = earliest;

  const v = values(RETIRE);
  const plan = retirementPlan({ ...v, inflation: v.inflation / 100 });
  const today = $('today').checked;
  const money = (n, deflator = plan.deflator) => (today ? n / deflator : n);

  chart.data.labels = plan.points.map(p => p.age);
  chart.data.datasets[0].data = plan.points.map(p => money(p.corpus, p.deflator));
  chart.data.datasets[1].data = plan.points.map(p => money(p.paidIn, p.deflator));
  chart.data.datasets[2].data = plan.points.map(() => money(plan.target));
  chart.update();

  const short = plan.gap > 0;
  $('verdict').className = `verdict ${short ? 'short' : 'ok'}`;
  $('verdict').innerHTML = short
    ? `<b>Retirement shortfall</b><p>You need to increase your monthly savings by <strong>${rupees(plan.extra)}</strong> to reach your goal.</p>`
    : `<b>On track</b><p>At this pace you would pass your goal with <strong>${rupees(money(plan.corpus - plan.target))}</strong> to spare.</p>`;

  const lasts = plan.lastsTo >= 100 ? 'Past 100' : plan.lastsTo <= v.retireAge ? 'Under a year' : `Age ${plan.lastsTo}`;
  $('facts').innerHTML = [
    [`Savings at ${v.retireAge}`, rupees(money(plan.corpus))],
    ['What you need', rupees(money(plan.target))],
    ['Money lasts until', lasts],
    [`${rupees(v.spend)} of living costs becomes`, rupees(plan.monthlySpendThen)],
  ].map(([k, t]) => `<div><dt>${k}</dt><dd>${t}</dd></div>`).join('');
}

function updateCover() {
  const v = values(COVER);
  const need = lifeCover({ spend: v.famSpend, yearsNeeded: v.famYears, loans: v.loans, existing: v.existing });
  $('cover').textContent = need ? rupees(need) : 'No extra cover';
  $('cover-note').textContent = need ? 'of term life cover would fill the gap.' : 'needed on these numbers.';
}

$('sliders').addEventListener('input', update);
$('today').addEventListener('change', update);
$('cover-sliders').addEventListener('input', updateCover);
update();
updateCover();
document.fonts.ready.then(() => chart.update());
