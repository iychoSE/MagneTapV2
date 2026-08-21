# Latchline — handoff

Everything a new contributor needs, in one sitting. If this file grows past about
400 lines, something in it belongs somewhere else.

---

## What this is

A one-button grappling-hook runner for portrait mobile.

> **Hold to latch. Let go to fly.**

The world scrolls, you fall, and anchor rings pass by. Holding throws your line
at the nearest one and you swing around it; letting go slings you off along the
tangent. A run lasts 20–90 seconds and the restart is instant.

**Read `design/BRIEF.md` next.** It carries the mechanic, the physics in exact
arithmetic, the scoring model and the screen list.

**Status: pre-M0.** Designed, not built. See `design/MILESTONES.md`.

---

## Where this came from

A deliberate pivot from the first MagneTap — a one-button magnetic *polarity*
runner built to an unusually high engineering standard. It is not a failed
project; its determinism architecture, accessibility system and measurement
discipline are why this one starts where it does.

It had one defect that two years of measurement could not fix, and this project
attacks exactly that: **its rule had a recall cost, and greed saturated.** A
pendulum removes the first by construction — the tether is drawn, so nothing must
be recalled under pressure — and the second, because reaching further *is* the
trajectory rather than a number.

`design/PREDECESSOR.md` carries what it taught. **Read it before proposing any
mechanic.** `design/COMPETITION.md` carries who else ships this mechanic — and
the answer is a great many people, which decides what this project has to be.

> The first MagneTap is a private repository. If you have it checked out
> alongside this one, its `seed/` directory holds the full-fidelity version of
> that document plus a file-by-file manifest of what may be copied across. This
> repository is public, so nothing here quotes its internals.

---

## Non-negotiables

Full set in `design/GUARDRAILS.md`. The four that will bite you first:

**The simulation is deterministic and a server replays it.** A client submits its
press/release frames and the server re-runs the whole run to verify the score.

- In `packages/sim` use `+ − × ÷` and `sqrt` only. `Math.pow`, `Math.hypot`,
  `Math.sin`, `Math.cos` and `Math.atan2` are banned there and a test enforces it.
- **The swing's rotation constants are decimal literals, never computed.**
- Never use wall-clock time in the sim. A decay "after ~5 seconds" is 600 frames.
- Every tie-break is explicit and ordered — especially anchor selection.

**`CONFIG_VERSION` must be bumped whenever the tuning surface changes**, including
a single authored coordinate.

**The fairness contract is not a preference.** A player who reads the track and
latches competently dies 0% of the time, and correct input always survives.

**Engagement comes from making SCORING demand risk, never from making SURVIVAL
harder.**

---

## Repo map

Most of this does not exist yet — it is the shape M0 and M1 build into.

```
packages/sim/          the deterministic simulation. The oracle.
  src/determinism.ts   the allowed maths. Read its header first.
  src/rng.ts           seeded RNG + the daily-seed namespace
  src/constants.ts     the tuning surface. Every constant carries its reason.
  src/sim.ts           the swing, the world, death
  src/replay.ts        replay shape + validation + re-run
  test/                includes the banned-identifier grep

apps/client/           the web game. Canvas renderer, decoupled from the sim.
apps/server/           re-runs every submitted replay; derives the score itself.
tools/                 the harnesses — personas, sweeps, browser checks.
design/                BRIEF, GUARDRAILS, PREDECESSOR, MILESTONES, REJECTED
.claude/skills/        sixteen discipline skills; see its README
```

---

## Workflow

- Develop on a feature branch, open a PR into `main`, squash merge.
- After a squash merge, restart the branch from main:
  `git fetch origin main && git checkout -B <branch> origin/main`
- **CI is `workflow_dispatch`-only, deliberately, and the local pre-push hook is
  the real gate.** Actions minutes are billed on private repositories and the
  full suite is not cheap, so verification runs where it is free: on your
  machine, before anything reaches GitHub. `npm run hooks:install` once per
  clone. CI is the manual backstop for what a local run cannot cover -- a clean
  environment, a different runner, cross-engine determinism -- so **dispatch it
  before merging**, not on every push.
- Bypass the local gate with `SKIP_LOCAL_CI=1 git push`, visibly, and say so in
  the PR body. **An unverified push that claims to be verified is the only
  outcome this arrangement cannot survive.**

---

## Tests

```
npm run test:fast        # unit + sim sweeps
npm run test:browser     # a real Chromium, four viewport heights
npm run test:slow        # the long sweeps
```

**The height sweep is the check, not a detail of it.** Three of four defects real
players found in the predecessor were invisible at 390×844 and appeared at
390×664 — the same phone with a URL bar showing.

---

## Check integrity — read before trusting a green suite

- **Assert the property, never the spelling.**
- **If a check goes red for an obviously correct change, suspect the check
  first.**
- **Control-test every new check**: confirm it FAILS when the behaviour is
  removed.
- **A tool not wired into `package.json` is a tool nobody re-runs.**

---

## How this project is steered

The owner playtests and reports in plain language, and those reports repeatedly
beat measurement in the predecessor. **Treat a play report as primary evidence,
then go and measure the CAUSE rather than fixing the symptom.** When they say
something you shipped is useless, believe them the first time.

**One structural warning.** The owner is the best player of this game alive.
Their reports are excellent evidence about deep play and near-zero evidence about
the first thirty seconds, where every new player forms their opinion. **Check
every proposed change against the depth at which it first becomes possible.**

---

## This repository is public

The predecessor is private and its measured internals stay there. Describe a
finding by **what it teaches**, not by quoting the other project's segment names,
constant names or exact tuning ratios. `design/PREDECESSOR.md` is written to that
line — match it.

The licence is `All rights reserved`, deliberately and reversibly. See `LICENSE`.

---

## The current question

Everything is arranged around one gate, in `design/MILESTONES.md`:

> **Day-1 retention on strangers. Above 25%, the loop works. Below 15%, it does
> not hold people and we stop and reconsider.**

The predecessor's brief listed *"is it fun?"* as unanswerable. It is not — it is
answerable by putting the game in front of a thousand strangers and reading the
curve, and that is the one experiment it never ran.

**Do not start M6 before M5's number exists.**
