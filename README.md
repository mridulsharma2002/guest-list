# Guest List

**Phones off at school. A guest list for homework.**

New Brunswick's updated Policy 311 makes the school day phone-free: Kindergarten to Grade 8 since September 2026, Grades 9 to 12 from February 1, 2027. Guest List follows that policy. It helps with the other half, homework time at home.

Live (planned): https://guestlist.mridulmerges.ca · Dev: https://guestlist-dev.mridulmerges.ca

## How it works, in one picture

```mermaid
flowchart LR
    A["Explanation page<br/>(index.html)"] --> B["1-minute demo<br/>4 questions"]
    B --> C["Your guest list<br/>+ exact phone steps"]
    C --> D["Focus screen"]
    C --> E["Study Buddy<br/>moderated AI"]
    A -.-> F["Class vote"]
```

1. **Read the story.** One idea per screen: the school rule, homework time, who decides, Study Buddy, quizzes, and the class vote.
2. **Take the demo.** Four questions: who you are, when homework time is, which apps get in, and which phone.
3. **Get the steps.** The page writes the exact settings for iPhone Screen Time or Android Digital Wellbeing / Family Link. The phone does the blocking, not the website.

## Screenshots

| Focus screen | Study Buddy | Quiz me | Class vote |
|---|---|---|---|
| ![Focus screen](docs/focus.jpg) | ![Study Buddy](docs/buddy.jpg) | ![Quiz](docs/quiz.jpg) | ![Vote](docs/vote.jpg) |

## Who decides?

- **At school:** the school. Phones stay put away. Guest List does nothing there.
- **At home:** whoever holds the phone's Screen Time passcode, usually a parent.
- **Can't agree?** A teacher starts a class vote. Students, parents and teachers each pick apps, and everyone sees what all three groups agree on.

## The idea in pseudocode

```
when an app opens during homework time:
    if app is on the guest list: let it in
    else: it waits
```

That's an allowlist: deny by default, allow what's needed. Study Buddy uses the same idea for AI:

```mermaid
flowchart LR
    Q[Question] --> R{Personal info?}
    R -- yes --> X[Stopped]
    R -- no --> G1{Safety model<br/>checks question}
    G1 -- unsafe --> X
    G1 -- ok --> T[Tutor<br/>hints, not answers]
    T --> G2{Safety model<br/>checks answer}
    G2 -- unsafe --> X
    G2 -- ok --> A[Student sees it]
```

The safety model is Llama Guard 3. Violence, crime, weapons, hate, sexual content and self-harm are blocked; health, law, elections and copyright questions are allowed (`ALLOWED_CATEGORIES` in `src/ask.js`). A self-harm question gets support info (988, Kids Help Phone) instead of a plain refusal.

## Free by design

Workers AI gives each account 10,000 free neurons a day (reset at 00:00 UTC). A Durable Object (`Budget`) meters our own use. Each question reserves its worst-case cost (220 neurons, guaranteed by capped history and a 350-token answer limit, see `test/budget.test.js`) before any model runs, then settles with the real cost. Daily caps are 7,000 (prod) + 1,500 (dev), under the free allowance. When the cap is hit, Study Buddy rests until the next day; everything else keeps working.

## Honest limits

- A web page can't block other apps. Only the phone's own settings can, so the site writes the steps and you flip the switches.
- No AI filter is perfect. Study Buddy is a helper, not a replacement for a teacher.
- Votes are anonymous and one per browser, not one per person. Treat results as a conversation starter.

## Privacy

- No accounts. Your list and saved contact stay in your browser (localStorage).
- A vote stores a random id, a role and a list of apps. No names, emails or IPs. No analytics, no cookies.
- Study Buddy chats live only in the open page. The Worker keeps nothing.

## Code

Static pages in `public/` (no framework, no build), served by a Cloudflare Worker (`src/worker.js`). Each vote is one Durable Object with SQLite storage. `src/ask.js` is the AI pipeline; without an AI binding (local dev) it falls back to a canned demo so the UI still runs.

```
npm install
npm test            # node --test
npm run dev         # http://localhost:8787
npm run deploy:dev  # guestlist-dev.mridulmerges.ca
npm run deploy      # guestlist.mridulmerges.ca
```

Built by [Mridul Sharma](https://mridulmerges.ca) in Fredericton. Not affiliated with any school, district or government. Code: MIT.
