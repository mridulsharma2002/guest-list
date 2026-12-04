# Guest List

**Phones off at school. A guest list for homework.** New Brunswick's updated Policy 311 makes the school day phone-free (K-8 since September 2026, grades 9-12 from February 1, 2027). Guest List helps with the other half: a homework-time guest list of apps, the exact phone settings, and Study Buddy, a moderated AI tutor that turns review into a quick game.

Live (planned): https://guestlist.mridulmerges.ca · Dev: https://guestlist-dev.mridulmerges.ca

- **Set up focus mode.** Pick your hours and a guest list of apps (calls, texts, maps…). The page writes the exact steps for iPhone (Screen Time Downtime + Always Allowed) or Android (Focus mode, Family Link).
- **Focus screen.** A calm home-screen page: big clock, focus mode status, and only the buttons you allowed. One saved person to call, Texts, Maps, and press-and-hold to call 911. Works for kids and grandparents too.
- **Study Buddy, a moderated AI.** A tutor that gives hints, not answers. Every message passes four checks: personal info is stopped on the server before any model sees it, a safety model (Llama Guard 3) checks the question, the tutor answers, and the safety model checks the answer too. Self-harm gets support info (988, Kids Help Phone) instead of a refusal. Nothing is stored.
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

Study Buddy uses the same idea for AI:

```
ask(question):
    if has_personal_info(question): stop
    if not safety_check(question): stop
    answer = tutor(question)            # hints first
    if not safety_check(question, answer): stop
    return answer
```

The moderation policy is a list too: violence, crime, weapons, hate, sexual content and self-harm are blocked; health, law, elections and copyright questions are flagged but allowed (`ALLOWED_CATEGORIES` in `src/ask.js`).

## Free by design

Workers AI gives an account 10,000 free neurons a day (reset 00:00 UTC). A Durable Object (`Budget`) meters our own use: each question reserves its worst-case cost (220 neurons, guaranteed by capped history and a 300-token answer limit, see `test/budget.test.js`) before any model runs, then settles with the real cost from token usage. Daily caps are 7,000 (prod) + 1,500 (dev), under the free allowance. When the cap is hit, Study Buddy rests until midnight UTC; nothing else stops working.

## Honest limits

- A web page can't block other apps. Only the phone's own settings can, so the site writes the steps and you flip the switches.
- No AI filter is perfect. Study Buddy is a helper, not a replacement for a teacher.
- Votes are anonymous and one per browser, not one per person. Treat results as a conversation starter.

## Privacy

- Your school-mode settings and your saved contact stay in your browser (localStorage). They're never sent anywhere.
- A vote is a random id your browser made, a role (student, parent, teacher) and a list of apps. No names, emails or IPs are stored. No analytics, no cookies.
- Study Buddy chats live only in the open page. The Worker passes them to Workers AI and keeps nothing; a per-IP rate limit (8 a minute) is counted in memory, not stored.

## How it works

Static pages in `public/` (no framework, no build), served by a Cloudflare Worker (`src/worker.js`). Each vote is one Durable Object with SQLite storage, so every poll is isolated and consistent. `src/poll.js` holds the pure logic (validation and tally) and is unit tested. `src/ask.js` is the AI pipeline (Workers AI: `@cf/meta/llama-guard-3-8b` + `@cf/meta/llama-3.3-70b-instruct-fp8-fast`); without an AI binding (local dev) it falls back to a canned demo so the UI and checks still run.

```
npm install
npm test          # node --test
npm run dev       # wrangler dev on http://localhost:8787
npm run deploy:dev  # dev Worker guest-list-dev at guestlist-dev.mridulmerges.ca
npm run deploy      # production at guestlist.mridulmerges.ca
```

Built by [Mridul Sharma](https://mridulmerges.ca). Not affiliated with any school, district or government. Code: MIT.
