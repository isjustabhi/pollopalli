# Pollopalli Student Merit Gift

Community site for 10th class students who reside in Pollopalli Gram Panchayat to submit official SSC results for a ₹5,000 merit gift.

Students enter marks on the form. They do not upload a memo. Selected students are called to verify the result or asked to send the marks memo. Intermediate students are not eligible.

## Run locally

```bash
cp .env.example .env
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). Organizer review is at [http://localhost:3000/organizer](http://localhost:3000/organizer).

Set `ORGANIZER_PASSWORD` in `.env` before sharing the site.

## What is stored

Application details stay on the server in `data/`. They are not shown on a public leaderboard.
