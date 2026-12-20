const $ = id => document.getElementById(id);

/* Financial health umbrella */

const PANELS = [
  { id: 'cash', q: 'Three months of expenses saved', fix: 'Build up three months of expenses in a plain savings account first. Everything else leans on it.' },
  { id: 'health', q: 'My own health cover, not just through work or parents', fix: 'Get a health policy of your own. Cover from an employer or parent can end just when you need it.' },
  { id: 'family', q: 'Life cover, or nobody relies on my income', fix: 'If someone depends on your income, look at term life cover. The calculator shows how much.' },
  { id: 'later', q: 'Money going towards retirement', fix: 'Start a small monthly amount for retirement. When you are young, time does most of the work.' },
  { id: 'debt', q: 'No unpaid card or app loans', fix: 'Clear card and app loans. Few investments earn as much as that interest costs you.' },
];
const POINTS = { yes: 20, partly: 10, no: 0 };
const answers = {};

$('health').innerHTML = PANELS.map(p => `
  <fieldset><legend>${p.q}</legend><div class="seg">
    ${[['yes', 'Yes'], ['partly', 'Partly'], ['no', 'No']].map(([v, t]) =>
      `<label><input type="radio" name="${p.id}" value="${v}"><span>${t}</span></label>`).join('')}
  </div></fieldset>`).join('');

const CX = 280, TOP = 66, RIM = 290, GROUND = 540;
const EDGE = [-230, -138, -46, 46, 138, 230];
const ribDown = d => `C${CX + 0.55 * d} ${TOP} ${CX + d} ${RIM - 123} ${CX + d} ${RIM}`;
const ribUp = d => `C${CX + d} ${RIM - 123} ${CX + 0.55 * d} ${TOP} ${CX} ${TOP}`;
const panelPath = i => {
  const a = EDGE[i], b = EDGE[i + 1];
  return `M${CX} ${TOP}${ribDown(a)}Q${CX + (a + b) / 2} ${RIM - 34} ${CX + b} ${RIM}${ribUp(b)}Z`;
};

// Each column of rain stops at the canopy unless the panel above it is missing.
function rain() {
  let out = '';
  for (let x = 12, n = 0; x < 560; x += 19, n++) {
    const panel = PANELS.findIndex((_, i) => x >= CX + EDGE[i] && x < CX + EDGE[i + 1]);
    const open = panel < 0 || answers[PANELS[panel].id] === 'no';
    const d = Math.min(1, Math.abs(x - CX) / 230);
    const canopy = RIM - (RIM - TOP) * Math.sqrt(1 - d * d);
    const end = open ? (x > 145 && x < 415 ? 400 : GROUND) : canopy - 8;
    for (let y = -20 + (n * 47) % 70; y < end - 28; y += 74) out += `M${x} ${y}v20`;
  }
  return out;
}

const REDS = ['#e8402f', '#d92b1c', '#d92b1c', '#bf2317', '#a91d12'];

function draw() {
  const panels = PANELS.map((p, i) => {
    const fill = { yes: REDS[i], partly: 'url(#patch)', no: 'none' }[answers[p.id]] ?? (i > 2 ? '#f3d3de' : '#fff');
    return `<path d="${panelPath(i)}" fill="${fill}"/>`;
  }).join('');
  $('umbrella').innerHTML = `
    <defs><pattern id="patch" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="16" height="16" fill="#fff"/><rect width="9" height="16" fill="#d92b1c"/></pattern></defs>
    <path class="rain" d="${rain()}"/>
    <path d="M0 ${GROUND}H560V600H0z" fill="#3a1230"/>
    <path d="M${CX} 44V404" stroke="#3a1230" stroke-width="9" stroke-linecap="round"/>
    ${panels}
    <path d="${EDGE.map(d => `M${CX} ${TOP}${ribDown(d)}`).join('')}" fill="none" stroke="#3a1230" stroke-width="4" stroke-linecap="round"/>
    <path d="M150 448v-12q0-30 30-30h200q30 0 30 30v12z" fill="#1d6fa3"/><path d="M340 406h40q30 0 30 30v12h-56q0-28-14-42z" fill="#14517a"/>
    <path d="M150 448h260v92H150z" fill="#2a86c0"/><path d="M354 448h56v92h-56z" fill="#1d6fa3"/>
    <path d="M150 448h260" stroke="#3a1230" stroke-width="5"/>
    <path d="M190 406v134M370 406v134" stroke="#ffc629" stroke-width="9"/>
    <rect x="262" y="436" width="36" height="42" rx="3" fill="#ffc629"/><circle cx="280" cy="455" r="5" fill="#3a1230"/><path d="M280 455v12" stroke="#3a1230" stroke-width="4"/>
    <path d="M318 366h38l-5 40h-28z" fill="#fff"/><path d="M321 376h32l-4 30h-25z" fill="#b8632b"/>
    <path d="M200 388h62v18h-62z" fill="#fff"/><path d="M200 388h62v6h-62z" fill="#ffc629"/><path d="M208 374h50v14h-50z" fill="#d92b1c"/>`;
}

function update() {
  const given = Object.keys(answers).length;
  $('score').textContent = !given ? '?' : Object.values(answers).reduce((n, a) => n + POINTS[a], 0);
  draw();
  if (!given) return;
  const weakest = PANELS.find(p => answers[p.id] === 'no') ?? PANELS.find(p => answers[p.id] === 'partly');
  $('advice').textContent = weakest ? weakest.fix
    : given === 5 ? 'No leaks. Check once a year, and again whenever your job or family changes.'
    : `Good so far. ${5 - given} to go.`;
}

$('health').addEventListener('change', e => { answers[e.target.name] = e.target.value; update(); });
update();

/* Scam quiz. Text in [brackets] is highlighted after answering. */

const MESSAGES = [
  {
    from: 'NPS-ALERT', scam: true,
    text: 'Dear subscriber, your pension account will be [BLOCKED today]. Update KYC at [nps-kyc-verify.example] or lose your balance of Rs 84,200.',
    why: 'The threat and the deadline are there to stop you thinking, and the link is not an official address. Open the NPS site yourself instead of tapping.',
  },
  {
    from: 'Your bank', scam: false,
    text: 'Your PMJJBY premium of Rs 436 will be [debited from a/c ending 4471] on 31 May. Please keep enough balance. [We never ask for your OTP or PIN.]',
    why: 'It asks you to do nothing except keep money in your own account. There is no link, no fee and no number to call. If unsure, check in your bank’s app.',
  },
  {
    from: 'IRDAI Dept', scam: true,
    text: 'Congratulations! Bonus of Rs 1,75,000 approved on your lapsed policy. [Pay Rs 4,999 GST] to release the amount. Contact [Bonus Officer, IRDAI Dept].',
    why: 'You never pay to receive your own money. IRDAI is the regulator, so it doesn’t hand out bonuses or have “bonus officers”.',
  },
];
const ENDINGS = [
  'Read the three signs and try again. It gets easier quickly.',
  'Two of them caught you out. The three signs are worth two minutes.',
  'Close. One of them got past you.',
  'Now send this to someone who wouldn’t get them all.',
];
let at = 0, right = 0;
const answerButtons = [...document.querySelectorAll('[data-answer]')];

function showMessage() {
  const m = MESSAGES[at];
  $('sender').textContent = m.from;
  $('count').textContent = `Message ${at + 1} of 3`;
  $('sms').innerHTML = m.text.replace(/\[(.+?)\]/g, '<span>$1</span>');
  $('sms').className = 'sms';
  $('quiz-side').replaceChildren();
  answerButtons.forEach(b => { b.disabled = false; b.className = ''; });
}

function answer(e) {
  const m = MESSAGES[at], last = at === MESSAGES.length - 1;
  const ok = (e.currentTarget.dataset.answer === 'scam') === m.scam;
  if (ok) right++;
  answerButtons.forEach(b => { b.disabled = true; });
  e.currentTarget.className = 'picked';
  $('sms').classList.add(m.scam ? 'is-scam' : 'is-real');
  $('quiz-side').innerHTML = `<h3>${ok ? 'Right' : 'Not quite'}. This one ${m.scam ? 'is a scam' : 'looks genuine'}.</h3><p>${m.why}</p>
    ${last ? `<p class="tally"><strong>${right} of 3.</strong> ${ENDINGS[right]}</p>` : ''}
    <button type="button" id="next-sms">${last ? 'Start again' : 'Next message'}</button>
    ${last ? '<a href="/guides/scams">Read the three signs</a>' : ''}`;
  $('next-sms').addEventListener('click', () => {
    if (last) { at = 0; right = 0; } else at++;
    showMessage();
    answerButtons[0].focus({ preventScroll: true });
  });
  $('next-sms').focus({ preventScroll: true });
}
answerButtons.forEach(b => b.addEventListener('click', answer));
showMessage();
