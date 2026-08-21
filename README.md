# Latchline

A one-button grappling-hook runner for portrait mobile.

> **Hold to latch. Let go to fly.**

The world scrolls, you fall, and anchor rings pass by. Holding throws your line
at the nearest one and you swing around it; letting go slings you off along the
tangent. A run lasts 20–90 seconds and the restart is instant.

**Status: M0 complete.** The swing physics exist, are exact, and are gated. No
renderer yet — `node tools/trace.mjs` draws a run as ASCII. M1 is the first
playable.

```
npm install && npm run test:fast      # the gate
node tools/trace.mjs 209458           # watch a run
node tools/trace.mjs --sweep 40       # the shape across seeds
```

---

## Why a V2 rather than more V1

The predecessor was a one-button magnetic *polarity* runner, engineered to an
unusually high standard and measured unusually thoroughly. It had one defect that
two years of work could not fix, and this project exists to attack exactly that.

**Its rule had a recall cost.** Deciding what to do meant classifying an object,
recalling which way the rule ran for that class, mapping that to a state, and
comparing it to the state you were holding — inside about a second and a third of
warning. Measured, the overwhelming majority of the moments the game produced
were *lookups* with one correct answer rather than decisions with something to
weigh, and the weakest player tiers died mostly to the central rule failing to
land rather than to reflexes failing.

**And greed saturated.** Reaching harder for an optional reward was worth real
points but carried no penalty for over-committing at any reaction speed, so
"how far do I reach" had no wrong answer.

**A pendulum fixes both by construction.**

- *Nothing to recall.* The tether is drawn on the screen. You can be wrong about
  timing; you cannot be wrong about what the game is asking.
- *Greed cannot saturate.* Reaching further **is** the trajectory. Latch wide and
  you leave faster and travel further — and swing wider, take longer, and arrive
  at the next anchor with less margin. There is no tuning knob that removes that,
  because it is geometry rather than a rule.

## Where to look

| for | read |
|---|---|
| The game — mechanic, physics, scoring, screens | [`design/BRIEF.md`](design/BRIEF.md) |
| What cannot change, and why | [`design/GUARDRAILS.md`](design/GUARDRAILS.md) |
| The plan, and the gates that can stop it | [`design/MILESTONES.md`](design/MILESTONES.md) |
| What the predecessor taught, and what carries | [`design/PREDECESSOR.md`](design/PREDECESSOR.md) |
| **The field, and where this actually stands** | [`design/COMPETITION.md`](design/COMPETITION.md) |
| Ideas already tried and killed here | [`design/REJECTED.md`](design/REJECTED.md) |
| Repo map, workflow, conventions | [`HANDOFF.md`](HANDOFF.md) |

## The one question this project exists to answer

The predecessor's own brief listed *"is it fun?"* as unanswerable from inside the
project. It is not unanswerable. It is answerable by putting the game in front of
a thousand strangers and reading the retention curve — and that is the one
experiment it never ran.

Everything in [`design/MILESTONES.md`](design/MILESTONES.md) is arranged to run
it early and cheaply, with the numbers that decide each step written down before
the work rather than after.

## `.claude/skills/`

Sixteen skills covering the disciplines a funded studio would staff as separate
roles — design, economy, onboarding, ergonomics, accessibility, feel, audio,
performance, QA, telemetry, monetisation, growth, legal, localisation,
production and launch. They are repo-agnostic; see
[`.claude/skills/README.md`](.claude/skills/README.md).

## Licence

`All rights reserved` — deliberately the restrictive placeholder, because it is
the reversible choice. Read [`LICENSE`](LICENSE); it explains the reasoning and
what to replace it with.
