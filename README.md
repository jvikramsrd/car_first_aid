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
cp car-first-aid/backend/.env.example car-first-aid/backend/.env   # then set JWT_SECRET
npm run dev --prefix car-first-aid/backend
npm run dev --prefix car-first-aid/frontend                        # in a second terminal
```

Open http://localhost:5173. Vite forwards `/api` to the backend on port 5000.

`npm run seed --prefix car-first-aid/backend` **replaces** all mechanics and parts with sample data. The samples are made up, phone numbers included, so do not run it against a production database.

`npm run make-admin --prefix car-first-aid/backend -- you@example.com` makes a registered user an admin. Only admins can add mechanics, parts and towing services.

## Test

```bash
npm test
TEST_MONGODB_URI=mongodb://localhost:27017 npm test   # also run the database tests
npm run lint
```

## Deploy to Vercel

The project's Root Directory must be the repository root. Set these under Settings → Environment Variables, then redeploy:

| Variable | |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string, including the database name. Atlas must allow connections from anywhere (`0.0.0.0/0`), as Vercel has no fixed IPs. |
| `JWT_SECRET` | `openssl rand -hex 64` |
| `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY` | Optional. Any OpenAI-compatible API, for AI diagnoses. |

`/api/health` shows which of these the deployment has picked up.

## Deploy with Docker

```bash
cd car-first-aid
cp .env.example .env   # then set JWT_SECRET
docker compose up --build -d
```
