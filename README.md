# My school blocked Cool Math Games. We found the cracked one.

An interactive story, with numbers, about blocking, workarounds and homework time. Written after New Brunswick made the school day phone-free (Policy 311: Kindergarten to Grade 8 since September 2026, Grades 9 to 12 from February 1, 2027).

**Stop chasing what to block. Pick what's allowed and make it good.**

It's a sketch of an idea, not a product. Two ways in: the full story (`index.html`) and a 60-second version (`demo.html`). There's also a clickable phone mockup of what homework time could look like (`mockup.js`).

Numbers on the page: RAND (May 2026): 56% of students tried a trick to get around phone rules, and about half still check phones in class even where they're banned (about 8 in 10 under loose rules). Brookings (Sept 2026): phone use in core classes rose from 28% to 42% over a school year. Common Sense Media (2023): median 43 minutes of phone use during the school day. Pew (2024): 72% of US high school teachers call phone distraction a major problem.

Live (planned): https://guestlist.mridulmerges.ca · Dev: https://guestlist-dev.mridulmerges.ca

![The top of the page](docs/top.jpg)

## The figures

**1. Be the filter.** Sites fly toward a student and you tap the games to block them. New copies keep showing up (`crackedcoolmathgames.com`, `coolmath-unblocked.io`…), and each one gets through until you've seen it. A blocklist can only stop what someone has already seen.

![Fig. 1, blocklist](docs/blocklist.jpg)

**2. Flip it.** Same sites, but the filter now has a guest list. Make up any site you like; if it isn't on the list, it waits. That's an allowlist: deny by default, allow what's needed.

![Fig. 2, allowlist](docs/allowlist.jpg)

```
blocklist                      allowlist
if site in blocklist:          if app in guest_list:
    block it                       let it in
else:                          else:
    let it through  ← leaks        it waits
```

**3. Make the allowed thing the fun thing.** Policy 311 is the strictest allowlist there is, and kids still look for workarounds. What got me off the unblocked games site wasn't a better filter. It was a learning game I actually wanted to play. Fig. 3 is a 30-second taste: three quick questions, points for speed, a best score to beat.

![Fig. 3, quiz](docs/quiz.jpg)

**4. If it's an AI, it needs a guest list too.** A live AI tutor where every message goes through four checks. Try a homework question, a phone number, or something sketchy, and watch where it stops.

![Fig. 4, AI checks](docs/ai-checks.jpg)

```mermaid
flowchart LR
    Q[Question] --> R{Personal info?}
    R -- yes --> X[Stopped]
    R -- no --> G1{Llama Guard 3<br/>checks question}
    G1 -- unsafe --> X
    G1 -- ok --> T[Llama 3.3 tutor<br/>hints, not answers]
    T --> G2{Llama Guard 3<br/>checks answer}
    G2 -- unsafe --> X
    G2 -- ok --> A[Student sees it]
```

Violence, crime, weapons, hate, sexual content and self-harm are blocked. A self-harm question gets support info (988, Kids Help Phone) instead of a plain refusal. Rules live in `ALLOWED_CATEGORIES` in `src/ask.js`.

The page ends with the exact iPhone Screen Time and Android steps for a homework-time allowlist, because both phones already have one built in.

## Free by design

Workers AI gives each account 10,000 free neurons a day. A Durable Object (`Budget`) reserves each question's worst-case cost (220 neurons) before any model runs, then settles with the real cost. Daily caps are 7,000 (prod) + 1,500 (dev), under the free allowance, so the AI pauses for the day before it could ever cost money. See `test/budget.test.js`.

## Privacy

No accounts, no analytics, no cookies. Questions sent to the AI aren't stored. Scores stay in your browser.

## Code

Plain HTML, CSS and JS in `public/` (no framework, no build), served by a Cloudflare Worker (`src/worker.js`).

| File | What it is |
|---|---|
| `public/index.html`, `explainer.css`, `explainer.js` | The explainer and its four figures |
| `src/ask.js` | The AI pipeline (falls back to a canned demo locally) |
| `src/budget.js` | The daily cost cap |
| `public/ask.html` | The full Study Buddy chat |

Extras from earlier versions are still in `public/` (a focus screen and a class vote), but the explainer doesn't depend on them.

```
npm install
npm test            # node --test
npm run dev         # http://localhost:8787
npm run deploy:dev  # guestlist-dev.mridulmerges.ca
```

Built by [Mridul Sharma](https://mridulmerges.ca) in Fredericton. Not affiliated with any school or government. Sources: gnb.ca Policy 311 and the Aug 28, 2026 release; Brookings (Sept 2026); RAND (May 2026). Code: MIT.
