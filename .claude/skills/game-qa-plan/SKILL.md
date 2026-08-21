---
name: game-qa-plan
description: Builds and reviews a game's test strategy — device matrix, severity taxonomy, regression suites, release exit criteria, playtest protocol, and the check-integrity rules that stop a green suite from lying. Use this whenever writing a test or a verification script, when deciding what to test before a release, when a bug slipped past the tests, when a check goes red for a change that is obviously correct, when planning device coverage, and when setting up a playtest with real people. Also use whenever someone says "the tests pass" as evidence that something works.
---

# Testing a game, and testing the tests

Games fail differently from applications: the defects that matter most are
emergent, timing-dependent, device-specific, or only visible to a human eye. A
test suite that behaves like an application's will be green while the game is
broken.

Half this skill is therefore about **check integrity** — the discipline of making
sure a passing test means anything at all.

---

## Part 1 — Check integrity

This is first because it is the part most teams skip and the part that costs the
most. In one carefully-tested project, **four times in a single session a check
was green while the thing it guarded was broken, and twice the check would have
blocked the fix.**

- A spacing audit labelled content one way **without reading the data it was
  classifying**. The only way to silence it was to introduce the very bug it
  existed to prevent. *The check prescribed the defect.*
- A date check asserted that a raw stored value **appeared on screen** — that is,
  it asserted the bug was present, and would have gone red for the correction.
- A contrast check pinned itself to a specific drawing call — a *shape* rather
  than a *job* — so a legitimate simplification turned it red.
- A results-screen check asserted a readout separated two populations, which is
  not the same question as whether it tells one player anything about their own
  run. The number it blessed read 100% for every honest player.

Four rules follow, and they are worth more than any amount of coverage:

1. **Assert the property, never the spelling.** Test what the thing is for, not
   how it is currently written.
2. **If a check goes red for a change that is obviously correct, suspect the
   check first.**
3. **Control-test every new check: confirm it FAILS when you remove the
   behaviour it guards.** Assume nothing. One project found a check written with
   `fails++` where `fails` was a `const` — it would have thrown rather than
   reported, and never ran at all because both branches passed.
4. **A check that did not run must never be reported as a check that passed.**
   No "tool missing, so skip" paths. Exit non-zero with the command that fixes it.

And one more, mundane and expensive: **a tool that is not wired into the task
runner is a tool nobody re-runs.** In one project two audits were reachable only
by knowing the filename, and that is how one of their results came to be quoted
as its own opposite for a week.

## Part 2 — What to test, by layer

| layer | what it catches | what it cannot see |
|---|---|---|
| **Unit / simulation** | maths, determinism, state transitions | anything about the screen |
| **Property / sweep** | fairness, balance, exploits, "is every level winnable" | feel |
| **Rendered-browser** | contrast, target size, overlap, hit-testing, what a player *sees* | feel, hands |
| **Device** | performance, thermals, input, OS lifecycle | design |
| **Human playtest** | comprehension, fun, frustration, where a thumb lands | anything quantitative |

**The rendered-browser layer is the one most projects lack**, and it is where a
surprising class of defect lives. None of contrast, effective target size,
overlap or "which control reads as primary" is knowable from a stylesheet. One
project shipped a 1.43:1 border, a 14px in-run cue and a primary button narrower
than its secondary, all past a green suite.

**Sweep the viewport in that layer.** Three of four defects real players found in
one project were invisible at 390×844 and appeared at 390×664 — the same phone
with a URL bar showing. Every automated check ran at 844.

## Part 3 — The device matrix

Build it from **install data by device model** once you have any; from market
share in your target regions before that.

- **Start with the top 20–30 devices** by share; expand to 50+ only for large
  titles.
- Cover **both platforms, several OS versions, and both ends of the hardware
  range**. The low end is where casual games actually fail.
- Include at least one **small phone**, one **tablet or foldable**, and one device
  with a **notch/safe-area**.
- Genre priorities differ: casual and hypercasual should weight **low-end
  compatibility and load time**; anything with progression should weight **save
  integrity**; anything real-time should weight **network resilience**; anything
  live-service should weight **regression on every content patch**.

Automation handles routine regression. **Manual testing remains essential** for
gestures, input feel, and UI flow — nothing automated has an opinion about
whether a control feels responsive.

## Part 4 — Severity taxonomy

Agree this once and use the same words everywhere:

| severity | definition | release posture |
|---|---|---|
| **S1 Blocker** | data loss, crash on a common path, progress unrecoverable, purchase taken without delivery | never ship |
| **S2 Critical** | core loop broken on a supported device, a player can be killed by correct input, a legal/compliance breach | never ship |
| **S3 Major** | a feature does not work as designed; a workaround exists | ship only with a named owner and a date |
| **S4 Minor** | cosmetic, rare, or low-impact | ship, log it |
| **S5 Polish** | it bothers us and not them | backlog |

Track **time-to-resolution** and aim for something like 80% closed within a
sprint. A rising S3 count with a flat close rate is the signal that a release is
in trouble, well before anyone feels it.

## Part 5 — Release exit criteria

Write these down before the release branch exists:

- Zero S1/S2 open.
- Full regression pass on the device matrix.
- **Crash-free session rate above 99.5%** over the last 1,000 sessions.
- Performance budget met per tier at depth and after a soak (`game-perf-budget`).
- Accessibility audit clean (`game-accessibility-audit`).
- Store/compliance checklist clean (`game-legal-compliance`).
- The first-session funnel measured, not assumed (`game-onboarding-funnel`).

## Part 6 — The human playtest

The protocol that produces the most information per tester:

- **Five to eight people.** You want spread, not volume: 2–3 who have never seen
  it (the most valuable testers you have, and you get one first session each),
  1–2 who play a lot of phone games (they find the exploits), 1 who plays almost
  none (they find the assumptions), 1 on a tablet or foldable, 1 on a small phone.
- **Say only: "It's a one-button game. Here's my phone."** Then stop talking.
  Every word you add contaminates the result. If they ask what to do, say *"see
  what you can work out."* You are testing whether the game explains itself.
- **Watch their hands and face, not the screen.** You already know what the screen
  does. What you cannot get any other way is where their thumb lands, when they
  lean in, and the moment they stop looking frustrated and start looking absorbed.
- **Let them fail.** The first time you help, the session is over as a source of
  truth.
- **Record what they say verbatim.** Paraphrase loses the finding. *"I did nothing
  but watch my avatar traverse through them"* named a mechanism; "level 3 was
  boring" would not have.

Then: **treat the report as primary evidence and go and measure the cause.** In
one project, *"slow and easy… waiting on the next obstacle"* was not a difficulty
problem at all — measured, the deep game was *poorer*, not harder.

---

## Output format

```
## Test plan / QA review — <scope>

**Layers covered:** <unit / property / rendered / device / human>  — gaps: <list>
**Device matrix:** <n> devices, derived from <source>
**Viewport sweep:** <heights>

**Check integrity review:**
| check | asserts a property or a spelling? | control-tested? | verdict |

**Open by severity:** S1 <n> · S2 <n> · S3 <n> · S4 <n>
**Crash-free rate:** <n>%
**Exit criteria:** <met / not met, per line>

**Recommendation:** SHIP / HOLD — <the specific blocking item>
```

## Common failure modes

- **Coverage as a goal.** A high-coverage suite of checks that assert spellings
  is worse than a small suite that asserts properties, because it is trusted.
- **No control test.** A check that has never been seen to fail has never been
  shown to work.
- **Skipping instead of failing** when a tool is unavailable.
- **One viewport, one device, one text size.**
- **Coaching during a playtest.** The most expensive habit on this list.
- **Treating a flaky failure as noise.** Re-run once to confirm an infrastructure
  failure; a second failure is real. "Flake" is not a root cause.
