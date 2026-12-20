import express from 'express';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { match, validate } from './lib/match.js';
import { simplify } from './lib/simplify.js';

const root = import.meta.dirname;
const read = file => readFileSync(path.join(root, file), 'utf8');
const { schemes, checkedOn } = JSON.parse(read('data/schemes.json'));

// Every page is an HTML fragment in views/, wrapped in views/layout.html.
const PAGES = {
  '/': ['home', 'Demystifying your financial future'],
  '/calculator': ['calculator', 'Retirement and coverage calculator'],
  '/schemes': ['schemes', 'Scheme matcher'],
  '/simplifier': ['simplifier', 'Policy simplifier'],
  '/guides/annuity': ['guides/annuity', 'What is an annuity?'],
  '/guides/scams': ['guides/scams', '3 signs of an insurance scam'],
  '/guides/hospital-bill': ['guides/hospital-bill', 'Why a ₹5 lakh policy may not pay ₹5 lakh'],
};

function render(view, title, url) {
  const section = url.startsWith('/guides') ? '/' : url;
  return read('views/layout.html')
    .replace('{{title}}', () => title)
    .replace('{{main}}', () => read(`views/${view}.html`))
    .replace(`data-nav="${section}"`, 'aria-current="page"');
}

const app = express();
app.disable('x-powered-by');
// Render puts the visitor's address in a header. Elsewhere that header can't be trusted.
if (process.env.RENDER) app.set('trust proxy', true);
app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(root, 'public')));
app.get('/vendor/chart.js', (_req, res) => res.sendFile(path.join(root, 'node_modules/chart.js/dist/chart.umd.min.js')));

for (const [url, [view, title]] of Object.entries(PAGES)) {
  app.get(url, (_req, res) => res.send(render(view, title, url)));
}

app.post('/api/schemes/match', (req, res) => {
  const error = validate(req.body);
  if (error) return res.status(400).json({ error });
  res.json({ checkedOn, ...match(schemes, req.body) });
});

// Limits per minute. The header above can be faked, so the total cap is what protects the Gemini quota.
const PER_VISITOR = 10, TOTAL = 60;
const hits = new Map();
let total = 0;
setInterval(() => { hits.clear(); total = 0; }, 60_000).unref();

app.post('/api/simplify', async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (text.length < 20) return res.status(400).json({ error: 'Paste at least a full sentence.' });
  if (text.length > 4000) return res.status(400).json({ error: 'That is over 4,000 characters. Paste one clause at a time.' });

  const count = (hits.get(req.ip) ?? 0) + 1;
  if (count > PER_VISITOR) return res.status(429).json({ error: 'That was a lot of clauses. Wait a minute and try again.' });
  if (total >= TOTAL) return res.status(429).json({ error: 'The simplifier is busy right now. Wait a minute and try again.' });
  hits.set(req.ip, count);
  total++;

  try {
    res.json(await simplify(text, { key: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL || undefined }));
  } catch (err) {
    console.error('Simplifier failed:', err.message);
    res.status(502).json({ error: 'The AI did not answer properly. Your text is still here, so try again in a moment.' });
  }
});

app.use((_req, res) => res.status(404).send(render('404', 'Page not found', '')));
app.use((err, _req, res, _next) => {
  if (!err.status || err.status >= 500) console.error(err);
  res.status(err.status || 500).json({ error: 'That request could not be read.' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Chhatri is open at http://localhost:${port}`));
