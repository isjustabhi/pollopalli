# Pollopalli Student Merit Gift

Community site for students who reside in Pollopalli Gram Panchayat to submit official board exam results for a small merit gift.

## Run locally

```bash
cp .env.example .env
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). Organizer review is at [http://localhost:3000/organizer](http://localhost:3000/organizer).

Set `ORGANIZER_PASSWORD` in `.env` before sharing the site.

## What is stored

Applications and marks memos stay on the server in `data/` and `uploads/`. They are not shown on a public leaderboard.

On Render, set `ORGANIZER_PASSWORD` and `SESSION_SECRET`. For durable uploads, attach a persistent disk and point `DATA_DIR` and `UPLOAD_DIR` at folders on that disk.
