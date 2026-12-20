// Matches a person's four quiz answers against data/schemes.json.

export const OPTIONS = {
  work: ['student', 'salaried', 'gig', 'business', 'none'],
  age: { '18-19': [18, 19], '20-25': [20, 25], '26-35': [26, 35], '36-40': [36, 40], '41-50': [41, 50], '51-65': [51, 65], '66-69': [66, 69], '70+': [70, 99] },
  goals: ['retirement', 'health', 'family', 'savings'],
  income: ['low', 'middle', 'taxed'],
};

const GOAL_WORDS = {
  retirement: 'retirement income',
  health: 'health safety',
  family: 'protecting your family',
  savings: 'safe long-term saving',
};

export function validate(a) {
  if (!a || typeof a !== 'object') return 'Please answer the four questions.';
  if (!OPTIONS.work.includes(a.work)) return 'Tell us what kind of work you do.';
  if (!Object.hasOwn(OPTIONS.age, a.age)) return 'Choose your age group.';
  if (!Array.isArray(a.goals) || !a.goals.length || !a.goals.every(g => OPTIONS.goals.includes(g))) return 'Pick at least one goal.';
  if (!OPTIONS.income.includes(a.income)) return 'Tell us about your income.';
  return null;
}

// Returns why a scheme is closed to this person, or null if it looks open.
function blocker(s, a) {
  const [lo, hi] = OPTIONS.age[a.age];
  const overlaps = ([min, max]) => lo <= max && hi >= min;
  if (s.alsoAges && overlaps(s.alsoAges)) return null;
  if (!s.work.includes(a.work)) return 'work';
  if (!overlaps(s.ages)) return `It is open to people aged ${s.ages[0]} to ${s.ages[1]}.`;
  if (s.tax && a.income === 'taxed') return s.id === 'esic' ? 'It has a wage limit of ₹21,000 a month.' : 'It is closed to income-tax payers.';
  if (s.tax === 'low-only' && a.income !== 'low') return 'It is for people earning ₹15,000 a month or less.';
  return null;
}

export function match(schemes, a) {
  const matches = [];
  const ruledOut = [];
  for (const s of schemes) {
    const hits = s.goals.filter(g => a.goals.includes(g));
    if (!hits.length) continue;
    const why = blocker(s, a);
    if (!why) matches.push({ ...s, matchedGoals: hits.map(g => GOAL_WORDS[g]) });
    else if (why !== 'work') ruledOut.push({ name: s.name, reason: why });
  }
  matches.sort((x, y) => x.priority - y.priority);
  return { matches, ruledOut };
}
