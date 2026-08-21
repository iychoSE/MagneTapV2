# Game studio skills

Sixteen skills covering the disciplines a funded studio would staff as separate
roles, written so one person — or Claude — can pick up the right hat for the
question in front of them.

They are **repo-agnostic**. Nothing in them is specific to any one game; the
worked examples come from a real project's measurements, which is what makes the
advice concrete rather than generic.

---

## The set

| skill | the hat | invoke it when |
|---|---|---|
| [`game-design-review`](game-design-review/SKILL.md) | systems designer | a mechanic is proposed, or the game is boring |
| [`game-economy-balance`](game-economy-balance/SKILL.md) | economy designer | scoring, multipliers, currencies, exploits |
| [`game-onboarding-funnel`](game-onboarding-funnel/SKILL.md) | product owner / UX researcher | retention, tutorials, the retry loop |
| [`mobile-ergonomics-review`](mobile-ergonomics-review/SKILL.md) | interaction designer | controls, touch targets, latency, layout |
| [`game-accessibility-audit`](game-accessibility-audit/SKILL.md) | accessibility specialist | colour, contrast, text, motion, EU compliance |
| [`game-feel-and-juice`](game-feel-and-juice/SKILL.md) | game feel / art director | it plays correctly but feels dead |
| [`game-audio-haptics`](game-audio-haptics/SKILL.md) | audio designer | sound, vibration, missed cues |
| [`game-perf-budget`](game-perf-budget/SKILL.md) | technical director | frame rate, heat, memory, load time |
| [`game-qa-plan`](game-qa-plan/SKILL.md) | QA lead | testing, device coverage, release criteria |
| [`game-telemetry-plan`](game-telemetry-plan/SKILL.md) | data analyst | events, KPIs, funnels, cohorts |
| [`game-monetization-design`](game-monetization-design/SKILL.md) | monetisation designer | ads, IAP, pricing, revenue modelling |
| [`game-growth-listing`](game-growth-listing/SKILL.md) | UA / ASO marketer | distribution, store listing, creatives, sharing |
| [`game-legal-compliance`](game-legal-compliance/SKILL.md) | legal / compliance | data, children, loot boxes, licences, ratings |
| [`game-localization`](game-localization/SKILL.md) | localisation manager | other languages and markets |
| [`game-production-plan`](game-production-plan/SKILL.md) | producer / PO | planning, milestones, gates, priorities |
| [`game-launch-readiness`](game-launch-readiness/SKILL.md) | release manager / live ops | go/no-go, rollout, week one, incidents |

**Start with [`game-production-plan`](game-production-plan/SKILL.md)** if you are
unsure which one you need — it carries a routing table from "the question sounds
like this" to the discipline that owns it. Routing the question correctly is
usually more than half the answer: a retention problem answered with the
engineering hat becomes a performance optimisation, and nobody ever asks whether
a second session happened.

---

## How to use them

**In Claude Code**, they are discovered automatically from `.claude/skills/` and
invoked either by name (`/game-design-review`) or by Claude when the description
matches what you are doing. Each description is written to trigger on the
*situation*, not just the keyword — "players don't come back" should reach
`game-onboarding-funnel` without anyone typing "funnel".

**In another repo**, copy the folder:

```bash
cp -r .claude/skills/game-* ../other-project/.claude/skills/
cp    .claude/skills/README.md ../other-project/.claude/skills/
```

**Across every project**, install them at user level instead, so they follow you:

```bash
mkdir -p ~/.claude/skills
cp -r .claude/skills/game-* ~/.claude/skills/
```

**For a non-game project**, several transfer with no changes at all —
`mobile-ergonomics-review`, `game-accessibility-audit`, `game-perf-budget`,
`game-telemetry-plan`, `game-legal-compliance`, `game-localization` and
`game-launch-readiness` are about mobile software rather than about games.

---

## How they are written

Each skill follows the same shape, so they are quick to skim and quick to edit:

1. **Why the discipline exists** and the one framing that makes it tractable
2. **The method** — the checks, thresholds and sequence
3. **Real numbers**, benchmarked and dated
4. **An output format** to fill in, so a review produces an artifact rather than
   a conversation
5. **Common failure modes** — how this particular discipline usually goes wrong

Two conventions worth knowing:

**Numbers are dated.** Benchmarks (retention, eCPM, CPI, regulatory dates) were
gathered in **August 2026** and carry a note to re-check. Treat them as
calibration, not as truth — the shape of the argument survives longer than the
figure.

**The worked examples are real.** Where a skill says a thing was measured, it was
— by a project that built the mechanic, measured it, and threw it away. That is
why they are specific enough to argue with.

**But the predecessor's own figures are generalised here.** This repository is
public and that project is private, so its exact ratios and tier medians are
described by magnitude rather than quoted. The *rules* are unchanged — those are
the part that transfers. Externally-sourced benchmarks in `SOURCES.md` are quoted
exactly, because they are already public.

---

## Where the content came from

**Practice**, from a two-year mobile game project with unusually thorough
measurement: its rejected-mechanics log, its fairness contract, its check-integrity
rules and its playtest findings. Most of the sharpest lines here are that
project's mistakes, written down so they need not be repeated.

**Research**, gathered August 2026, spanning: mobile grip and thumb-zone
observation (Hoober, n>1,300); touch target accuracy across children and older
adults; touch latency perception thresholds; near-miss reward psychology;
flow and skill-challenge balance, including the pre-registered study that found
*no* significant effect — which is why this set treats difficulty tuning as a
hypothesis rather than a default; game feel and juice surveys; 2026 mobile
retention, ARPDAU, eCPM and CPI benchmarks; the hypercasual-to-hybridcasual
shift; HTML5 portal distribution economics; mobile performance and thermal
behaviour; game QA and device-matrix practice; localisation and
pseudo-localisation; and the 2026 regulatory position on the European
Accessibility Act, COPPA, GDPR-K and randomised rewards.

---

## A caveat that matters

`game-legal-compliance` is a planning aid so that compliance shapes the design
early, when it is cheap. **It is not legal advice**, the rules move faster than
documentation, and anything with real exposure needs a qualified lawyer in the
relevant jurisdictions. The skill marks which items those are.

---

## Improving them

These are drafts that have not been through an evaluation loop. The
`skill-creator` skill can run one: it generates realistic test prompts, runs them
with and against the skill, and shows a side-by-side so you can see whether the
skill actually changes the answer. It also has a description optimiser that tunes
triggering accuracy against a set of should-fire and should-not-fire prompts.

Worth doing for the three or four you reach for most. Not worth doing for all
sixteen.
