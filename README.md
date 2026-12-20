# Chhatri

Plain-language help with insurance, pensions and government schemes for young people in India. *Chhatri* is Hindi for umbrella.

| Page | What it does |
| --- | --- |
| `/` | Financial health score, short guides and a spot-the-scam quiz |
| `/calculator` | Retirement projection with the monthly shortfall, and a life cover estimate |
| `/schemes` | Four questions matched against `data/schemes.json` |
| `/simplifier` | Explains a policy clause in plain English with the Gemini API |

## Run it

You need Node.js 22.9 or newer.

```
npm install
npm start
```

Open http://localhost:3000. Use `npm run dev` to restart on changes and `npm test` to run the tests.

## Connect the AI simplifier

1. Get a key from https://aistudio.google.com/apikey
2. Copy `.env.example` to `.env` and paste the key after `GEMINI_API_KEY=`
3. Restart the server

Without a key the page shows a glossary of the terms it recognises. `.env` is ignored by Git, so never put the key anywhere else.

## Where things are

```
server.js            routes and the two API endpoints
lib/match.js         scheme matching rules
lib/simplify.js      Gemini request and glossary
data/schemes.json    scheme facts, edit this when rules change
views/               page content, wrapped by layout.html
public/js/finance.js the calculator's maths
test/                tests for all of the above
```

## Keeping it accurate

Scheme rules change. When you recheck them, update `data/schemes.json` and its `checkedOn` date, which is shown to visitors. The calculator's growth rates are assumptions, listed on the page itself.

## Deploying

It needs a host that runs Node, such as Render or Railway. GitHub Pages won't work because the Gemini key has to stay on a server. Set `GEMINI_API_KEY` in the host's environment settings.

Typeface: Anek Latin by Ek Type, under the SIL Open Font License (`public/fonts/OFL.txt`).
