# Off the Script

**A flight simulator for the hardest skill in teaching: reading a room in real time.**

A student blurts a confident wrong answer and the class takes its cue from them.
What you do next is the whole job — and it's genuinely hard. Off the Script is a
classroom cockpit where you run the moment: talk to students, deploy real
teaching moves, read backward into what each one is actually thinking, and try
to reach everyone — not just the loud one — before the misconception sets.

> A rehearsal space — not a replacement for real classroom practice and coaching.
> Students are fictional.

---

## Why it's built to be hard

Most "practice" tools have an obvious right answer. Real teaching doesn't. So
this is designed like a flight simulator — the intuitive move is often wrong, and
you only see your mistake in the consequences:

- **No safe move.** Revoice a wrong idea without pressing it and you *broadcast*
  the misconception to the whole class. Cold-call a student who doesn't feel safe
  and they freeze and withdraw. Just tell them the answer and they parrot it back
  without believing it. Every tool has a cost.
- **You must read before you fix — and you can be wrong.** Before you act, you
  commit a *hypothesis* about what a student is really thinking. The "Read the
  Mind" panel then reveals whether you read them right. A perfect move aimed at
  the wrong diagnosis still fails.
- **Attention is scarce and the cost is silent.** Spend your turns on the loud
  student and the quiet one drifts — turn by turn, unprompted — until they're
  gone. You're never warned; you just look over and they've checked out.
- **"Calm" is a trap.** The class-understanding meter only rises when real
  thinking surfaces. A polite, quiet room keeps it low — so a run can *feel* fine
  and still be a miss. The debrief replays what you couldn't see.

A first run should be humbling. That's the point.

## How a session runs

1. **The Moment (the cockpit).** A live roster, the room's dialogue, a move
   palette (press · revoice · wait · turn-and-talk · cold call · tell), a text box
   for what you actually say, and the **Read the Mind** panel for reading backward
   into each student. A class-understanding meter and a MISCONCEPTION
   ALIVE/FADING/RESOLVED light track whether you're truly getting through.
2. **Read the Room.** See where everyone actually landed — and discover who you
   lost while you were busy.
3. **The Pull-Aside.** One-on-one with the quiet student. Re-explaining the same
   way fails; you have to reach for something concrete and check it landed.
4. **Debrief.** The reveal: what was really in their heads, a replay of the
   moments you misread, and your growth edge.

## Grounded in the research

The leading teacher simulators (Mursion, TeachLivE) put candidates in an avatar
classroom — but rely on a live human actor "puppeteering" the students, which is
why almost no one can access them. This replaces the puppeteer with AI. The moves
it coaches are real discourse "talk moves" (Chapin, O'Connor & Anderson;
Deborah Ball), and the design comes straight from Elizabeth Green's *Building a
Better Teacher* ("reading backward through the minds of children"; don't steer
away from confusion) and David Cohen's *Teaching and Its Predicaments* (mistakes
as thinking, not errors; calm ≠ learning).

## The AI underneath

The simulation's pedagogy and difficulty run as a **deterministic engine** — on
purpose, so the challenge is consistent and the teaching logic is sound rather
than random. When an Anthropic API key is set, `/api/simulate` adds a live layer:
Claude rewrites the students' lines in character for variety. With no key, the
engine drives everything, so it's always fully playable.

## Run it

Requires Node 18+.

```bash
npm install
npm run dev      # fully playable with no API key
```

For live student dialogue, set a key and run the function:

```bash
cp .env.example .env     # paste your Anthropic API key
npm i -g vercel
vercel dev
```

## Deploy (free public link)

Push to GitHub → import at [vercel.com](https://vercel.com) → add env var
`ANTHROPIC_API_KEY` → deploy.

## Honest limitations / what's next

- It's rehearsal, not the real thing; teachers grow most from coaching on real
  practice. This complements that.
- Validate the student models and rubric with teacher-educators.
- More scenarios; let mentors author their own; model a full lesson arc.

## Stack

React + Vite, a deterministic simulation engine, one optional Vercel serverless
function for live Claude dialogue. All scenario/student data is local and fictional.
