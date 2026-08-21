# Working on Latchline

A daily grappling-hook course for portrait mobile. **Nothing is timed.** A fixed
budget of anchors, one shared course a day, and a replay-verified board. This
file is the set of rules that are expensive to rediscover. It is
loaded automatically every session, so it stays short on purpose — the reasoning
lives in the documents named at the bottom, and you should read those **on
demand**, not up front.

---

## Non-negotiables

**The simulation is deterministic and a server replays it.** A client submits its
press/release frames and the server re-runs the whole run to verify the score, so
anything that changes the simulation must produce bit-identical results on both
hosts.

- In `packages/sim` use `+ − × ÷` and `sqrt` only. `Math.pow`, `Math.hypot`,
  `Math.sin`, `Math.cos` and `Math.atan2` are banned there and a test enforces
  it. Helpers live in `determinism.ts`.
- **The swing's rotation constants are decimal literals, never computed.**
  `Math.cos(TAU / 240)` is a banned call even though it executes once. Compute it
  offline, paste the decimal, comment which angle it is.
- **Renormalise the tether unit vector every frame.** Repeated rotation drifts in
  magnitude, and the drift is invisible over one swing and fatal over a run.
- Never use wall-clock time in the sim. A decay "after ~5 seconds" is 600 frames.
- Prefer `a * k <= b * m` over a division when comparing — exact products beat a
  ratio that can round differently.
- **Every tie-break must be explicit and ordered.** Anchor selection especially:
  nearest wins, ties break by ascending index. A tie broken by iteration order is
  a replay divergence that appears in one run in a thousand.

**`CONFIG_VERSION` must be bumped whenever anything in `constants.ts` changes**,
including a single authored coordinate. Replays are only comparable within one
version. Forgetting this silently invalidates nothing and corrupts everything.

**The fairness contract** (`design/GUARDRAILS.md`) is not a preference: a player
who reads the track and latches competently dies 0% of the time, nothing lethal
appears before the safety floor, and correct input always survives.

**Engagement comes from making SCORING demand risk, never from making SURVIVAL
harder.** Every attempt to make the game more interesting must go through what a
run pays, not what it kills you for.

**One thumb, whole screen, no second input.** No swipes, no on-screen buttons,
nothing a scored run needs beyond a tap and a drag. The rule underneath it:
*nothing may require the player to remember something the screen is not already
showing.*

**Nothing in a scored run is timed.** Real-time was dropped deliberately --
`DIRECTION.md` records why, and `REJECTED.md` records what it was costing. The
simulation is unchanged by this: it cannot tell a reflex from a deliberation.

**The goal is reach.** When two designs are defensible, the one that gets shared
wins the argument.

---

## Before proposing any mechanic

**Read `design/PREDECESSOR.md`.** It records what the predecessor project built,
measured and threw away. Three of its results will save you a fortnight each:

- **A mechanic that does not change how the avatar MOVES is invisible.** Three
  separate scoring mechanics failed there for exactly this reason.
- **Raising what a reward PAYS cannot separate a masher from a player**, because
  both parties collect rewards. Price risk in what it COSTS to take.
- **Greed with no downside is not a decision.** Reaching was well paid and still
  saturated, so "how far do I reach" had no wrong answer. Not repeating that is
  the entire reason this project exists.

If you want to revisit something in that document, say **which measurement you
think was wrong** or **what has changed**.

`design/REJECTED.md` is this project's own log. **Add to it whenever an idea
dies**, with the measurement that killed it. It was started empty on purpose — a
log begun late omits the first failures, which are the ones that repeat.

---

## Tests

```
npm run test:fast     # unit + sim sweeps
npm run test:browser  # a real browser, four viewport heights
npm run test:slow     # the long sweeps
```

`test:browser` renders the page and measures what a player SEES — contrast,
target size, spacing, which control reads as the primary one. None of that is
knowable from the stylesheet.

**The four-height sweep is the check, not a detail of it.** In the predecessor,
three of four defects real players found were invisible at 390×844 and appeared
at 390×664 — the same phone with a URL bar showing. A check that lays the page
out at a single size is measuring one phone, not the property.

Run all three before committing — **and re-run after editing documentation**, not
before. Some checks read the design docs, so a docs-only edit can turn a green
tree red.

**Never name a version number in a design document.** Describe the fact instead.

---

## Check integrity — read this before trusting a green suite

A **wrong** check is more dangerous than a missing one, because it passes and
nobody looks. In the predecessor project, four times in one session a check was
green while the thing it guarded was broken, and twice the check would have
blocked the fix. One classified content *without reading the data it was
classifying*, so the only way to silence it was to introduce the bug it existed
to prevent.

**Assert the property, never the spelling.** If a check goes red for a change
that is obviously correct, suspect the check first. If you write a new one,
**confirm it FAILS when the behaviour is removed** rather than assuming it works.

**A tool that is not in `package.json` is a tool nobody re-runs.** Keep
`verify:tooling` green.

---

## Aim work at where players actually are

The predecessor shipped three of its last four features past the depth three of
its four player tiers ever reached, because every play report came from an expert
run. **Check every proposed change against the depth at which it first becomes
possible, and against the persona medians from `npm run playtest`.**

A play report is primary evidence. Then go and measure the **cause** rather than
fixing the symptom. And when a tester says something you shipped is useless,
believe them the first time rather than defending it.

---

## This repository is public

The predecessor is private and its measured internals stay there. In this repo,
describe a finding by **what it teaches**, not by quoting the other project's
segment names, constant names or exact tuning ratios. `design/PREDECESSOR.md` is
already written to that line — match it.

The licence is `All rights reserved`, deliberately. See `LICENSE`.

---

## Answering the owner

**End every response with a short TL;DR** — a few lines, readable on a phone. The
detail goes above it, never inside it.

## Where to look

| For | Read |
|---|---|
| **Why the game is shaped this way, and what was dropped** | `design/DIRECTION.md` |
| The game — mechanic, physics, scoring, screens | `design/BRIEF.md` |
| What cannot change, and why | `design/GUARDRAILS.md` |
| What the predecessor measured and killed | `design/PREDECESSOR.md` |
| **Who else ships this, and what survives** | `design/COMPETITION.md` |
| What has died *here* | `design/REJECTED.md` |
| The plan and the gates that can stop it | `design/MILESTONES.md` |
| The project, repo map, workflow | `HANDOFF.md` |
| Why each constant has its value | the comments in `constants.ts` |

**Keep the documents small.** No design document over 400 lines, and a handoff
readable in one sitting. The predecessor accumulated roughly seven thousand lines
of design documentation against fifteen thousand lines of source; the discipline
was excellent and the volume became a place where work went to be recorded
instead of shipped.
