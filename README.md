# CarFirstAid

Diagnose common car problems, find mechanics nearby and browse car parts.

- `car-first-aid/frontend` – React, Vite, Tailwind
- `car-first-aid/backend` – Express API, MongoDB
- `api/index.js`, `vercel.json` – run both as one Vercel project

Diagnoses work without any setup, from a built-in guide. Accounts, history, mechanics, parts and towing need MongoDB.

## Run locally

Needs Node 22 and a MongoDB.

```bash
npm run install:all
cp car-first-aid/backend/.env.example car-first-aid/backend/.env
npm run dev --prefix car-first-aid/backend
npm run dev --prefix car-first-aid/frontend                        # in a second terminal
```

Open http://localhost:5173. Vite forwards `/api` to the backend on port 5000.

`npm run seed --prefix car-first-aid/backend` adds sample mechanics and parts. The samples are made up, phone numbers included, so do not use them in production. It leaves existing data alone unless you add `-- --replace`.

`npm run make-admin --prefix car-first-aid/backend -- you@example.com` makes a registered user an admin. Only admins can add mechanics, parts and towing services.

## Test

```bash
npm test
TEST_MONGODB_URI=mongodb://localhost:27017 npm test   # also run the database tests
npm run lint
```

## Deploy to Vercel

The project's Root Directory must be the repository root. To connect a database, install [MongoDB Atlas](https://vercel.com/marketplace/mongodbatlas/atlas) from the Vercel Marketplace, pick the free cluster and connect it to the project. This sets `MONGODB_URI`. Then redeploy.

All environment variables (Settings → Environment Variables):

| Variable | |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string. The database is called `car-first-aid` unless the string names another. If you create the Atlas cluster yourself, its Network Access list must allow `0.0.0.0/0`, as Vercel has no fixed IPs. |
| `SMTP_USER`, `SMTP_PASS` | Optional, for "forgot password" emails. A Gmail address and an [app password](https://myaccount.google.com/apppasswords) are enough. |
| `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM` | Only for providers other than Gmail. The port must be 465 or 587. |
| `APP_URL` | Only if the links in emails should not use the project's Vercel address. |
| `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY` | Optional. Any OpenAI-compatible API, for AI diagnoses. |
| `VITE_CONTACT_EMAIL` | Email shown on the privacy and account deletion pages for data questions. Set it before launch; the pages leave the contact out without it. |

`/api/health` shows whether the database and email are connected, and if not, what to fix.

## Deploy with Docker

```bash
cd car-first-aid
docker compose up --build -d
```
