# Pollopalli Student Merit Gift

Community site for 10th class students who reside in Pollopalli Gram Panchayat to submit official SSC results for a small merit gift.

Students enter 10th class marks out of 600. They do not upload a memo. Selected students are called to verify the result or asked to send the marks memo. Intermediate students are not eligible.

Always-on public page: [https://isjustabhi.github.io/pollopalli/](https://isjustabhi.github.io/pollopalli/)

Application form: [https://docs.google.com/forms/d/e/1FAIpQLScp84kT43m_IWTYEDIjk9RbFE9rmjaWCH-lnkJCxOJxGWuMcg/viewform](https://docs.google.com/forms/d/e/1FAIpQLScp84kT43m_IWTYEDIjk9RbFE9rmjaWCH-lnkJCxOJxGWuMcg/viewform)

Form responses: [https://docs.google.com/forms/d/12YaH5MpXwj2cREIk6U5I4wgI0_t9xJiP8fK0U0tDB_s/edit](https://docs.google.com/forms/d/12YaH5MpXwj2cREIk6U5I4wgI0_t9xJiP8fK0U0tDB_s/edit)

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
