---
name: game-production-plan
description: Runs the producer, product-owner and technical-director side of a game project — mapping which discipline a question belongs to, setting milestones with gates decided in advance, keeping a rejected-ideas log and decision records, managing risk, and controlling documentation volume. Use this whenever planning a project or a milestone, prioritising a backlog, deciding what to build next, scoping a feature, running a retrospective, or when a small team needs to know which "hat" a problem actually needs. Also use when a project is busy but not progressing, which is usually a prioritisation failure rather than an execution one.
---

# Producing a game, including when you are the whole studio

At a mid-sized studio a producer owns timeline and budget, a technical director
owns technical direction and performance, a creative director owns the vision,
and design, art, audio, QA, analytics, marketing, legal, localisation, community
and live-ops each have owners. At a small studio one person wears all of them,
badly, in sequence.

**The failure mode is not lacking the skills. It is not knowing which one a
question belongs to**, so every question gets answered with whichever hat was
already on — usually engineering.

---

## The routing table

When something comes up, route it before answering it.

| the question sounds like | the discipline | the skill |
|---|---|---|
| "this mechanic would be cool" | systems design | `game-design-review` |
| "scoring feels off / a cheap strategy wins" | economy design | `game-economy-balance` |
| "players don't come back" | product / UX research | `game-onboarding-funnel` |
| "this button is awkward" | interaction design / ergonomics | `mobile-ergonomics-review` |
| "can colour-blind players play this" / EU launch | accessibility | `game-accessibility-audit` |
| "it stutters / the phone gets hot" | technical direction | `game-perf-budget` |
| "how do we know it works" | QA | `game-qa-plan` |
| "how is the game doing" | analytics | `game-telemetry-plan` |
| "how does this make money" | monetisation | `game-monetization-design` |
| "how do people find it" | marketing / UA / ASO | `game-growth-listing` |
| "are we allowed to do this" | legal / compliance | `game-legal-compliance` |
| "it plays fine but feels dead" | game feel / art direction | `game-feel-and-juice` |
| "they didn't notice the cue" | audio design | `game-audio-haptics` |
| "can we ship this in Germany" | localisation | `game-localization` |
| "are we ready to ship" | release management | `game-launch-readiness` |

**The routing itself is the value.** A retention problem answered with the
engineering hat becomes a performance optimisation; answered with the design hat
it becomes a difficulty change; only the product hat asks whether anyone reached
a second session.

## Milestones with gates decided in advance

The single most valuable production discipline available to a small team:

> **Write the number that decides success before doing the work, not after.**

A milestone without a gate ends when someone gets tired of it. A milestone with a
gate ends with a decision. And a gate written afterwards is a rationalisation —
the whole reason a project's negative results are trustworthy is that its bars
were set before the measurement.

Structure each milestone as:

```
M<n> — <one sentence of what will be true when this is done>
Duration: <estimate>
Gate: <the specific number, and the bar>
If the gate fails: <what happens — this must be a real option, including "stop">
```

**Order milestones so the cheapest disproof comes first.** The most expensive
mistake in game development is finding out in month six something that was
knowable in week two. For most games, the earliest cheap disproof is: *hand it to
three strangers and see whether they understand it without being told.*

**Do not start a later milestone before an earlier gate has a number.** One
project built a byte-identical second implementation of its simulation, plus a
server that re-ran every submitted run, to protect a leaderboard that no measured
player had ever climbed. The work was excellent. The sequencing was inverted.

## The rejected-ideas log

**Start it in week one, when it is empty.** A log started late omits the first six
failures, which are the ones that repeat.

Each entry needs: what was proposed, what was built or modelled, **the
measurement that killed it**, and what would have to change to reopen it. The
rule that makes it work:

> None of these are permanently forbidden. But re-proposing one as though it were
> new wastes a conversation — so if you want to revisit one, say **which
> measurement you think was wrong** or **what has changed**.

This is worth more than a backlog. A backlog is a list of things you have not
done; a rejected log is a list of things you now know.

## Decision records

For any choice that will be questioned later — an architecture, a constraint, a
guardrail — write down the **reason**, not just the decision. Six months on, a
constant with no comment looks arbitrary and gets changed, and the failure it was
protecting against comes back.

The best version of this convention: **every tuning constant carries a comment
saying what it was measured against.** Most of them record a failure that
produced the current number.

## Prioritisation

Rank by **size against return**, not by urgency, and check every candidate
against two questions most backlogs never ask:

1. **How many players reach this?** A feature gated behind a depth the median
   player never sees affects almost nobody, however good it is. Check against your
   persona medians (`game-onboarding-funnel`).
2. **What is the cheapest thing that would tell us this is wrong?** If a
   two-day measurement could kill a two-month feature, do the two days.

**Beware the backlog that grows faster than it drains.** A 1,700-line backlog is
not a plan; it is a list nobody can act on. Cap it, and let things leave by being
done or by being moved to the rejected log with a reason. Nothing should leave
silently.

## Risk register

Keep it short — five to ten live risks — and review it at every milestone.

| risk | likelihood | impact | early warning sign | mitigation |
|---|---|---|---|---|

The risks small game teams actually hit, in rough order of frequency:

1. **No distribution plan.** The game finishes and nobody sees it.
2. **No retention measurement**, so no one knows whether the loop works.
3. **Scope drift into systems work** because it is more comfortable than product
   work.
4. **Building for the team's own skill level**, which is the top decile of the
   audience.
5. **A compliance requirement discovered at launch** that changes the design.
6. **Platform dependency** — one channel, one policy change.
7. **Key-person risk**, which for a solo project is total.

## Documentation volume

The discipline is valuable and the volume is a cost. One project accumulated
**7,100 lines of design documentation against 15,000 lines of source**, plus an
87 KB handoff and a 70 KB readme — both too large for anyone to read, which means
neither was doing its job.

**Keep the practice, cap the volume.** Working limits:

- No design document over ~400 lines.
- A handoff readable in one sitting.
- If a document is too big to read, it is not documentation, it is an archive —
  split the current part out and let the rest be history.
- **A tool or document nobody can re-run or re-read is not maintained**, and will
  drift into being wrong. One project had two audits reachable only by knowing
  the filename, and one of their results was quoted as its own opposite for a week.

## Working solo

- **Batch by hat, not by feature.** Spend a session as the QA lead, a session as
  the product owner. Switching hats mid-task is where the routing failure happens.
- **Write the brief to yourself before building.** It catches the same errors a
  colleague would.
- **Get outside eyes on the two things you cannot self-assess**: whether it is
  fun, and whether a stranger understands it.
- **Schedule the unglamorous disciplines explicitly** — legal, localisation
  readiness, store listing — or they will be discovered at launch.

---

## Output format

```
## Production plan — <project or milestone>

**Current milestone:** M<n> — <what will be true>
**Gate:** <number, bar>   **If it fails:** <the real option>

**Milestones:**
| # | outcome | duration | gate | if failed |

**Routing check:** the top three open questions belong to <disciplines>

**Priorities, by size against return:**
| item | size | return | players reached | cheapest disproof |

**Risk register:** <5–10 rows>
**Rejected log:** <exists / started this week>  · entries: <n>
**Doc volume:** <lines> across <n> documents — within cap? yes/no
```

## Common failure modes

- **Gates written after the work.** Then everything passes.
- **Answering every question with the engineering hat**, because it is the one
  with the clearest feedback loop.
- **Sequencing infrastructure before validation.** Protecting an asset nobody has
  yet wanted.
- **A backlog as a substitute for a plan.**
- **Skipping the retrospective on a success.** The wins teach as much as the
  failures, and they are the ones nobody examines.
