---
name: game-telemetry-plan
description: Designs game analytics — event taxonomy, KPI definitions, funnel and cohort instrumentation, and privacy-safe local-first measurement — and interprets the resulting numbers against genre benchmarks. Use this whenever adding analytics or tracking, when someone asks how the game is performing or why retention is low, when defining what counts as a session/retained user/conversion, before a playtest or soft launch, and whenever a decision is being made without data that could have been instrumented. Also use when a privacy stance seems to conflict with measurement, because it usually does not.
---

# Instrumenting a game so the numbers mean something

Two rules frame everything below.

**Instrument before anyone plays.** None of this can be recovered after the fact.
A first session that was not measured is gone, and first sessions are the scarcest
data a game ever has.

**Define the metric before you collect it.** Most analytics arguments are two
people using the same word for different quantities.

---

## Event taxonomy

Design the schema deliberately; a taxonomy that grew organically cannot be
queried.

**Naming:** `object_action` in snake_case, past tense — `run_started`,
`run_ended`, `tutorial_step_completed`, `purchase_completed`. Consistency matters
more than the specific convention.

**Every event carries a common envelope:** session id, install id, app version,
**config/content version**, platform, device model, locale, and a monotonic
client timestamp plus the server receipt time. The content version is the one
teams forget and the one that makes historical comparison possible.

**The minimum useful set for a run-based game:**

| event | properties | answers |
|---|---|---|
| `app_opened` | cold/warm, source | sessions, DAU |
| `screen_viewed` | screen id, seconds | **the pre-play funnel** |
| `run_started` | mode, seed, run index in session | attempts per session |
| `run_ended` | duration, score, depth, cause of failure, inputs | the core loop |
| `tutorial_step_started` / `_completed` / `_abandoned` | step id | **per-step drop-off** |
| `setting_changed` | key, value | accessibility uptake |
| `error_raised` | label, message | stability |
| `purchase_*` / `ad_*` | see `game-monetization-design` | revenue |

**Keep event volume low and cardinality bounded.** A free-text property is a
column you cannot group by. An event fired per frame is a bill.

**Version the schema and never redefine an event in place.** If the meaning
changes, make a new event; otherwise every historical chart quietly becomes a lie.

## KPI definitions — write these down

| metric | define it as | trap |
|---|---|---|
| **Session** | activity with a gap under N minutes ending it. Pick N (30 is common) and write it down | different tools default differently |
| **DAU/MAU** | distinct installs active in a UTC day/28 days | timezone choice changes the number |
| **D1 / D7 / D30 retention** | share of an install cohort active on **day N after install day**, day 0 being install | "day 1" meaning install day is a common and expensive off-by-one |
| **Session length** | median, not mean — the tail is enormous | mean session length is nearly meaningless |
| **Conversion** | distinct payers ÷ distinct actives, over a stated window | lifetime vs windowed conversion differ by an order of magnitude |
| **ARPDAU** | revenue ÷ DAU for the day | ad revenue often lands days later; decide accrual vs cash |
| **LTV** | modelled revenue per install to a stated horizon (D30/D90/D180) | an unqualified "LTV" is not a number |
| **ROAS** | revenue ÷ spend, at a stated day | always name the day |
| **Crash-free rate** | sessions with no crash ÷ sessions | |

## Benchmarks to compare against (mobile, as of 2026)

| | D1 | D7 | D30 |
|---|---|---|---|
| Broad mobile median | 25–35% | 10–15% | — |
| Top performers | 40–50% | 20–25% | — |
| Hypercasual | under 25% | often under 10% | — |
| Hybridcasual | 30–35% (leaders 35–40%) | ~20% | ~10% |

For monetised titles: **D7 ROAS** is the usual early scaling signal and **D30
ROAS** validates it; payback is commonly targeted within **90–180 days**.

## The funnels that actually matter

1. **Install → first input.** Every screen, with seconds spent and exit rate.
   This is the funnel most teams never build and it is usually where the losses
   are. Target under five seconds to first input.
2. **Tutorial, per step.** Per-step drop-off is actionable; a completion rate is
   not.
3. **Run 1 → run 2 → run 5.** The retry loop. If run 2 does not happen, nothing
   downstream matters.
4. **Day 1 → day 2 return, by first-session behaviour.** Segment by what they did,
   not just whether they returned.

## Cohorts

Always cohort by **install date**, and separately by **acquisition source** and
**app version** once those exist. A blended retention number moves whenever the
mix moves, which makes it useless for judging a change.

**Compare like for like.** A version-over-version comparison needs the same day
counts and ideally the same source mix, or you are measuring your marketing.

## Privacy-safe measurement

A strict privacy stance and good measurement are compatible far more often than
teams assume.

- **Local-first works for playtesting.** One project stores everything in
  `localStorage`, sends nothing, and lets the player read, copy and erase it from
  a settings screen. A tester hands the summary back deliberately or not at all.
  It answers per-step drop-off perfectly.
- **A random token minted on first launch**, with only its hash stored server-side,
  gives cohorts and retention with no identity attached.
- **Aggregate at the edge** where you can: send counts and buckets, not raw event
  streams, when the question is a distribution.
- What a no-identity stance *does* block: cross-device identity, deterministic
  attribution, and lookalike audiences. What it does **not** block: retention,
  funnels, cohorts, A/B tests, streaks, leaderboards.

See `game-legal-compliance` before collecting anything from a game plausibly
played by children — the rules there are stricter than most defaults.

## Deciding from the numbers

- **State the decision the metric will drive before instrumenting it.** A metric
  no decision hangs on is a cost.
- **Pre-register the bar.** "We ship if D1 clears 25%" written before the data is
  worth more than any amount of analysis after it.
- **Beware the metric that reads the same for everyone.** One project shipped a
  results-screen readout that measured 100% for every honest player; it separated
  populations correctly and told an individual nothing.
- **Segment before concluding.** An average that moves can hide two segments
  moving in opposite directions, and usually does.

---

## Output format

```
## Telemetry plan — <scope>

**Decisions this instrumentation must serve:** <list — if empty, stop>

**Events:** <table: name, properties, the question it answers>
**Common envelope:** <fields>
**Volume estimate:** <events per session>

**KPI definitions:** <the ones this project will use, defined explicitly>
**Funnels:** <list>
**Cohorting:** <dimensions>

**Privacy posture:** <what is collected, what is not, where it is stored>
**Benchmarks to judge against:** <table>
**Pre-registered bars:** <metric → threshold → decision>
```

## Common failure modes

- **Instrumenting after launch.** The most expensive mistake in the discipline.
- **Tracking everything.** High-cardinality noise nobody queries, at a cost.
- **Redefining an event in place**, which corrupts history silently.
- **Reporting a blended metric across sources or versions** and treating the
  movement as a result.
- **An unqualified "LTV"** with no horizon attached.
- **Measuring retention on a game with nothing to return to**, then concluding the
  game is bad rather than that the meta-layer is missing.
