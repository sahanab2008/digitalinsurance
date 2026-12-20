const $ = id => document.getElementById(id);
const box = $('clause'), answer = $('answer');
const SAMPLE = 'Subject to sub-limits on room rent and mandatory copayment clauses under section 4B, the Company shall indemnify the Insured for reasonable and customary expenses, provided that room rent shall not exceed 1% of the Sum Insured per day, failing which all associated medical expenses shall be payable on a proportionate basis. Pre-existing diseases are excluded until the expiry of 36 months of continuous coverage.';

const el = (tag, text, cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls });
const count = () => { $('chars').textContent = `${box.value.length.toLocaleString('en-IN')} / 4,000`; };

function show(out) {
  if (out.source === 'glossary') {
    const list = document.createElement('dl');
    for (const t of out.terms) list.append(el('dt', t.term), el('dd', t.meaning));
    answer.replaceChildren(
      el('p', 'AI isn’t connected yet, so here is a glossary of the terms in your text. It doesn’t explain the clause as a whole.', 'notice'),
      out.terms.length ? list : el('p', 'We didn’t recognise any insurance terms in that text.'));
  } else if (!out.relevant) {
    answer.replaceChildren(el('p', 'That doesn’t look like insurance or pension text. Try pasting a clause from your policy.'));
  } else {
    const list = document.createElement('ul');
    for (const [title, text] of [['What it means', out.meaning], ['Catch to watch out for', out.catch], ['Ask before you sign', out.ask]]) {
      const li = document.createElement('li');
      li.append(el('h2', title), el('p', text));
      list.append(li);
    }
    answer.replaceChildren(list, el('p', 'Written by AI, which can get things wrong. The policy document is what counts.', 'hint'));
  }
}

$('simplify').addEventListener('submit', async e => {
  e.preventDefault();
  const go = $('go');
  go.disabled = true;
  go.textContent = 'Reading…';
  answer.replaceChildren(el('p', 'Reading the clause…', 'waiting'));
  try {
    const res = await fetch('/api/simplify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: box.value }) });
    const out = await res.json();
    if (!res.ok) throw new Error(out.error);
    show(out);
  } catch (err) {
    answer.replaceChildren(el('p', err instanceof TypeError ? 'We could not reach the server. Check your connection and try again.' : err.message, 'error'));
  } finally {
    go.disabled = false;
    go.textContent = 'Simplify';
  }
});
$('sample').addEventListener('click', () => { box.value = SAMPLE; count(); box.focus(); });
box.addEventListener('input', count);
count();
