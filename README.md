# Brick Mode

**Keep the phone. Lose the apps.** A school-hours guest list for your phone, made after the New Brunswick high school phone ban walkouts (November 2026).

Live (planned): https://brick.mridulmerges.ca · Dev: https://brick-dev.mridulmerges.ca

- **Set up school mode.** Pick your hours and a guest list of apps (calls, texts, maps…). The page writes the exact steps for iPhone (Screen Time Downtime + Always Allowed) or Android (Focus mode, Family Link).
- **Brick screen.** A calm home-screen page: big clock, school mode status, and only the buttons you allowed. One saved person to call, Texts, Maps, and press-and-hold to call 911. Works for kids and grandparents too.
- **Vote on the list.** Start a vote, share the link, and students, parents and teachers each pick their apps. The page shows where every group already agrees.

## The idea in pseudocode

```
when an app opens:
    if it's school hours and app is not on the list:
        block it
    else:
        let it open
```

That's an allowlist: deny by default, allow what's needed.

## Honest limits

- A web page can't block other apps. Only the phone's own settings can, so the site writes the steps and you flip the switches.
- Votes are anonymous and one per browser, not one per person. Treat results as a conversation starter.

## Privacy

- Your school-mode settings and your saved contact stay in your browser (localStorage). They're never sent anywhere.
- A vote is a random id your browser made, a role (student, parent, teacher) and a list of apps. No names, emails or IPs are stored. No analytics, no cookies.

## How it works

Static pages in `public/` (no framework, no build), served by a Cloudflare Worker (`src/worker.js`). Each vote is one Durable Object with SQLite storage, so every poll is isolated and consistent. `src/poll.js` holds the pure logic (validation and tally) and is unit tested.

```
npm install
npm test          # node --test
npm run dev       # wrangler dev on http://localhost:8787
npm run deploy:dev  # dev Worker brick-mode-dev at brick-dev.mridulmerges.ca
npm run deploy      # production at brick.mridulmerges.ca
```

Built by [Mridul Sharma](https://mridulmerges.ca). Not affiliated with any school, district or government. Code: MIT.
