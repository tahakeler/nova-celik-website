# NovaCelik website

The public website of NOVACELIK Company Limited, built with Next.js, TypeScript and Tailwind CSS.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run build` then `npm start` | Production build |
| `npm test` | Tests |
| `npm run lint` / `npm run typecheck` | Code checks |

## Where things are

| Change | File |
|---|---|
| Phone, email, address, menu | `src/lib/company.ts` |
| Services | `src/data/services.ts` |
| Questions and answers | `src/data/faq.ts` |
| Pages | `src/app/<page>/page.tsx` |
| Colors and fonts | `tailwind.config.js`, `src/styles/globals.css` |

## Meter data

The homepage chart and the dashboard read `src/data/meter.json`, made from the raw export in
`data/meter-export.xlsx`. The export switches from MW to kW partway through; the script corrects that.

```bash
pip install -r requirements.txt
python scripts/build_meter_data.py
```

## News page

`scripts/generate_news.py` refreshes `src/data/news.ts` from GNews. Set `GNEWS_API_KEY` in the
environment first; never put the key in the code. `scripts/install_news_cron.sh` schedules it daily.

## Contact form

The site has no mail server. The form opens the visitor's own email app with the message filled in.
