// All the money maths, kept apart from the page so it can be tested.

const monthlyRate = yearly => (1 + yearly) ** (1 / 12) - 1;

// What ₹1 saved at the start of every month is worth after `months`.
const savingFactor = (yearly, months) => {
  const r = monthlyRate(yearly);
  return r === 0 ? months : (((1 + r) ** months - 1) / r) * (1 + r);
};

export function retirementPlan({ age, retireAge, liveTo = 85, monthly, saved = 0, spend, inflation, growth = 0.1, laterGrowth = 0.07 }) {
  const years = retireAge - age;
  const corpusAt = y => saved * (1 + growth) ** y + monthly * savingFactor(growth, y * 12);

  // First year's spending in retirement, then enough to pay for every year after it.
  const firstYear = spend * 12 * (1 + inflation) ** years;
  let target = 0;
  for (let k = 0; k < liveTo - retireAge; k++) target += firstYear * ((1 + inflation) / (1 + laterGrowth)) ** k;

  const corpus = corpusAt(years);
  const gap = Math.max(0, target - corpus);
  const extra = Math.ceil(gap / savingFactor(growth, years * 12) / 50) * 50;

  // How long the money lasts at that level of spending.
  let left = corpus, lastsTo = retireAge, cost = firstYear;
  while (lastsTo < 100 && left >= cost) {
    left = (left - cost) * (1 + laterGrowth);
    cost *= 1 + inflation;
    lastsTo++;
  }

  const points = Array.from({ length: years + 1 }, (_, y) => ({
    age: age + y,
    corpus: corpusAt(y),
    paidIn: saved + monthly * 12 * y,
    deflator: (1 + inflation) ** y,
  }));
  return { years, corpus, target, gap, extra, lastsTo, monthlySpendThen: firstYear / 12, deflator: (1 + inflation) ** years, points };
}

export function lifeCover({ spend, yearsNeeded, loans, existing }) {
  return Math.max(0, spend * 12 * yearsNeeded + loans - existing);
}

export function rupees(n) {
  const r = Math.round(n);
  if (r >= 1e7) return `₹${+(r / 1e7).toFixed(2)} crore`;
  if (r >= 1e5) return `₹${+(r / 1e5).toFixed(1)} lakh`;
  return `₹${r.toLocaleString('en-IN')}`;
}
