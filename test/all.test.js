import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { match, validate } from '../lib/match.js';
import { simplify } from '../lib/simplify.js';
import { retirementPlan, lifeCover, rupees } from '../public/js/finance.js';

const { schemes } = JSON.parse(readFileSync(new URL('../data/schemes.json', import.meta.url)));
const alex = { work: 'gig', age: '20-25', goals: ['retirement', 'health'], income: 'middle' };
const ids = a => match(schemes, a).matches.map(s => s.id);

test('Alex, a freelancer aged 20-25, gets NPS and a health plan', () => {
  assert.equal(validate(alex), null);
  const found = ids(alex);
  for (const id of ['nps', 'apy', 'arogya', 'pmjay']) assert.ok(found.includes(id), id);
  assert.ok(!found.includes('epf'));
  assert.ok(!found.includes('pmsym'));
});

test('taxpayers are not offered APY, and are told why', () => {
  const a = { ...alex, income: 'taxed' };
  assert.ok(!ids(a).includes('apy'));
  assert.match(match(schemes, a).ruledOut.find(r => r.name.startsWith('Atal')).reason, /tax/);
});

test('age limits hold, and PM-JAY opens to everyone at 70', () => {
  assert.ok(!ids({ ...alex, age: '41-50' }).includes('apy'));
  assert.ok(ids({ work: 'none', age: '70+', goals: ['health'], income: 'taxed' }).includes('pmjay'));
  assert.ok(!ids({ work: 'none', age: '66-69', goals: ['health'], income: 'low' }).includes('pmjay'));
});

test('every combination of answers returns at least one scheme', () => {
  for (const work of ['student', 'salaried', 'gig', 'business', 'none'])
    for (const age of ['18-19', '20-25', '26-35', '36-40', '41-50', '51-65'])
      for (const goal of ['retirement', 'health', 'family', 'savings'])
        for (const income of ['low', 'middle', 'taxed'])
          assert.ok(ids({ work, age, goals: [goal], income }).length, `${work} ${age} ${goal} ${income}`);
});

test('bad answers are rejected', () => {
  assert.ok(validate({}));
  assert.ok(validate({ ...alex, age: 'toString' }));
  assert.ok(validate({ ...alex, goals: [] }));
});

test('saving the suggested extra closes the gap', () => {
  const input = { age: 22, retireAge: 60, monthly: 5000, spend: 20000, inflation: 0.06 };
  const before = retirementPlan(input);
  assert.ok(before.gap > 0 && before.extra > 0);
  assert.equal(retirementPlan({ ...input, monthly: 5000 + before.extra }).gap, 0);
});

test('compound growth matches a hand calculation', () => {
  const p = retirementPlan({ age: 30, retireAge: 31, monthly: 0, saved: 1000, spend: 1, inflation: 0 });
  assert.equal(Math.round(p.corpus), 1100);
  const flat = retirementPlan({ age: 30, retireAge: 31, monthly: 100, spend: 1, inflation: 0, growth: 0 });
  assert.equal(flat.corpus, 1200);
});

test('life cover and rupee formatting', () => {
  assert.equal(lifeCover({ spend: 20000, yearsNeeded: 10, loans: 100000, existing: 500000 }), 2000000);
  assert.equal(lifeCover({ spend: 0, yearsNeeded: 10, loans: 0, existing: 500000 }), 0);
  assert.equal(rupees(150000), '₹1.5 lakh');
  assert.equal(rupees(22800000), '₹2.28 crore');
});

const clause = 'Subject to sub-limits on room rent and mandatory copayment clauses under section 4B.';

test('without a key the simplifier uses the glossary', async () => {
  const out = await simplify(clause);
  assert.equal(out.source, 'glossary');
  assert.deepEqual(out.terms.map(t => t.term), ['Sub-limit', 'Room rent limit', 'Copayment']);
});

test('with a key it calls Gemini and returns three points', async () => {
  let sent;
  const fetchFn = async (url, init) => {
    sent = { url, init };
    const text = JSON.stringify({ relevant: true, meaning: 'm', catch: 'c', ask: 'a' });
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }));
  };
  const out = await simplify(clause, { key: 'test-key', fetchFn });
  assert.deepEqual(out, { source: 'ai', relevant: true, meaning: 'm', catch: 'c', ask: 'a' });
  assert.match(sent.url, /gemini-3\.8-flash:generateContent$/);
  assert.equal(sent.init.headers['x-goog-api-key'], 'test-key');
});

test('a Gemini failure is reported, not hidden', async () => {
  await assert.rejects(simplify(clause, { key: 'k', fetchFn: async () => new Response('quota', { status: 429 }) }), /429/);
});
