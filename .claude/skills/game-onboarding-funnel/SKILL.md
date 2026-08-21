---
name: game-onboarding-funnel
description: Audits and fixes the first session and the retry loop — time-to-first-action, tutorial length and drop-off, the death or results screen, near-miss framing, and the reasons a player comes back tomorrow. Use this whenever retention is low or unmeasured, whenever a tutorial is being written or extended, whenever someone asks why players do not come back, whenever designing a results/game-over screen, and before adding any content gated behind progress. Also use when deciding what to build next on a game that has no retention data, because this is almost always the answer.
---

# The first session and the loop back

Two numbers decide whether a game has a business: **how many players reach a
second run**, and **how many come back tomorrow**. Almost everything else is
downstream of them, and almost every small team spends its effort somewhere else.

Benchmarks to calibrate against (mobile, as of 2026):

| | D1 retention | D7 retention |
|---|---|---|
| Hypercasual | under 25% | often under 10% |
| Hybridcasual (light progression added) | 30–35%, leaders 35–40% | ~20% |
| Broad mobile games median | 25–35% | 10–15%, leaders 20–25% |

**That gap between hypercasual and hybridcasual is largely the meta-layer.** A
game with nothing to return to is not choosing simplicity; it is choosing a
one-session lifetime.

---

## Part 1 — Before the first input

Measure **time-to-first-action**: app open to the player's first meaningful
input, for a brand-new install. Target **under five seconds**.

Then count what stands in the way. Every screen, line of copy and legend chip
before the primary button is a place to leave. A common pattern in careful
projects is a menu carrying a wordmark, two rule lines, a scoring line and two
legend chips before the button most people opened the app for.

**The primary action is never displaced.** Promoting a tutorial into the primary
slot for first-time players is a well-intentioned trade that goes badly: the
genre convention is teach-in-play within five seconds, and a course in front of a
simple game is a funnel with a wall in it.

**Instrument every screen before the primary action.** Per-screen drop-off is
actionable — "12% leave at step three" — and an aggregate completion rate is not.
None of it can be recovered after the fact, which is why the instrumentation has
to exist before anyone plays. See `game-telemetry-plan`.

## Part 2 — Teaching

**Teach inside the first run, not before it.** The opening seconds of a real run
with reduced pressure, one object, and one word on screen will outperform a
lesson series for the median player. Offer the deeper tutorial *after* the first
failure, when the player has a reason to want it.

Rules that hold across projects:

- **Sentences during play are never read.** Reading and playing cannot happen at
  once. Use a single word carried by a distinct shape.
- **A frozen panel at the decision point is worse than nothing.** A player about
  to act dismisses it reflexively, so it interrupts without informing.
- **Put the cue next to the thing the player is watching.** One project's prompt
  sat at the bottom edge, 263px from the avatar and directly under the tapping
  thumb; testers reported not noticing it. Making it headline-sized did not help.
  Moving it to 26px under the avatar did. The problem was never the size.
- **A prompt that contradicts the goal above it is indistinguishable from no
  prompt at all.** Derive the cue from the lesson, not from whatever object
  happens to be nearest.
- **Never let an overlay cover the player's own avatar.** And test that at more
  than one viewport height — see `mobile-ergonomics-review`.
- **Every mechanic the game can produce must be teachable somewhere other than
  by dying to it.** Keep a check that asserts it. A new object type costs a
  lesson; budget for that when proposing one.

## Part 3 — The retry loop

This is the most-executed interaction in the entire product. Median hypercasual
session is about **6 minutes 42 seconds**; against runs of 15–90 seconds, that is
**8 to 20 restarts per sitting** — more frequent than any single obstacle.

**Measure it as a number:** milliseconds and taps from failure to next
controllable frame. Then attack it.

**The results screen has one job and usually four.** Correcting, reporting
statistics, showing submission state and getting the player back in are in
tension. Coaching belongs there for the first few failures; after that it is a
wall between a player and something they already decided to do.

### Near-miss framing is the most under-used mechanism in the genre

A near miss activates reward pathways **nearly identically to an actual win**,
raises striatal response and dopamine transmission relative to a clear loss, and
measurably increases motivation to try again — the effect claw machines exploit
for roughly a **30% higher retry rate**. It works with no prize delivered; the
anticipation is the reinforcement.

Two changes follow directly:

- **Say the delta, and only when it is small.** *"7 short of your best"* is a
  different screen from *"214"*. When the gap is large, say something else — a
  delta shown always teaches players the readout is decoration.
- **Draw the target in the world.** A personal best rendered as a line the player
  is running at, visible in advance, converts an abstract number into a finish.
  It usually costs nothing in the simulation.

Use this honestly. The mechanism is powerful and it is the same one gambling
products exploit; framing a real near miss is fair, manufacturing a fake one is
not. See `game-monetization-design` for where that line sits.

## Part 4 — Reasons to return

Ranked by cost, cheapest first. All four are compatible with collecting no
personal data at all, which is worth knowing if a privacy stance is being cited
as the blocker:

1. **A local day streak.** Stored on device, no account.
2. **Two or three rotating daily objectives**, seeded from the date so everyone
   gets the same ones and they can be talked about.
3. **A shared daily seed** — one track, everyone, comparable by construction.
   This is also the best share artifact a run-based game has.
4. **A personal-best ladder** with the next target named.

**Ship at least the first two before measuring retention**, or the measurement is
of a game that has no reason to be returned to and tells you nothing about the
loop.

---

## Part 5 — Aim work where the players actually are

The structural failure this skill exists to prevent: **a team's play reports come
from its best player**, so features get built for depths most players never
reach.

One project's own numbers — modelled median run by tier against the depth each
recent feature unlocks:

| tier | median run | reaches the last three features? |
|---|---|---|
| Novice | baseline | no |
| Casual | ~1.3× novice | no |
| Regular | ~1.8× novice | no |
| Expert | ~2.7× novice | yes |

Three of the last four things shipped lived past where three of four tiers ever
got, and one of them occupied a tutorial slot. Meanwhile the dominant failure for
the two weakest tiers was the game's central rule not landing, in the first
fifteen seconds.

**Check every proposed change against the depth at which it first becomes
possible, and against the persona medians.** Reports from an expert are excellent
evidence about deep play and near-zero evidence about the first thirty seconds,
where every new player forms their opinion.

---

## Output format

```
## Funnel audit

**Time-to-first-action:** <n>s   (target <5s)
**Screens before the primary action:** <n>  — <list>
**Per-screen drop-off:** <table, or "NOT INSTRUMENTED — fix this first">

**Teaching:** in-run / pre-run / both. First failure occurs at <n>s.
**Restart cost:** <n> taps, <n>ms to controllable.
**Results screen:** shows <list>. Near-miss framing: yes/no. Target in world: yes/no.
**Reasons to return:** <list, or "none">

**Feature aim check:**
| recent feature | first reachable at | tiers who reach it at median |

**Ranked recommendations:** <cheapest first, each with the number it should move>
```

## Common failure modes

- **Measuring completion instead of drop-off.** "70% completed" is not
  actionable; "12% leave at step three" is.
- **Testing retention before there is anything to return to.** You will measure
  the absence of a meta-layer and conclude the game is bad.
- **Treating the tutorial's quality as the question.** A superb tutorial in front
  of the game is still in front of the game.
- **Asking testers rather than measuring them.** Watch hands and faces. Time
  things. *"It's a one-button game, here's my phone"* and then stop talking is
  worth more than any questionnaire.
