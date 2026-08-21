---
name: game-launch-readiness
description: Runs the go/no-go review before a game ships and sets up what has to exist the day after — release checklist across every discipline, rollout plan, monitoring and alerting, player support, community response, incident and rollback procedure, and the first-week live-ops cadence. Use this whenever a release, launch, submission, soft launch or update is being planned; when asking whether something is ready to ship; when setting up crash monitoring or support channels; and after launch when deciding what to watch and what to do about it. Also use to plan a rollback before you need one.
---

# Go / no-go, and the day after

Launch is not an event, it is a state you have to be able to survive. This skill
is two checklists: **can we ship**, and **what must exist once we have**.

It aggregates the other skills. Where a line references one, run that skill
rather than guessing — this document is the index, not the analysis.

---

## Part 1 — The go/no-go checklist

Fill it in with evidence, not with confidence. A line marked "should be fine" is
a line that has not been checked.

### Product
- [ ] **First-session funnel measured**, not assumed — time-to-first-action,
      per-screen drop-off, run 1 → run 2 rate (`game-onboarding-funnel`)
- [ ] **A reason to return exists** and is in the build (streak, dailies, shared
      seed, best-ladder). Shipping without one means the retention number will
      measure its absence.
- [ ] Core loop validated with people **outside the team**
- [ ] Results/failure screen does its job in under two seconds

### Quality
- [ ] **Zero S1/S2 open** (`game-qa-plan`)
- [ ] Full regression pass on the device matrix
- [ ] **Crash-free session rate > 99.5%** over the last 1,000 sessions
- [ ] Checks control-tested — a suite of checks that have never failed has never
      been shown to work

### Performance
- [ ] Budget met **per device tier, at depth, after a soak** (`game-perf-budget`)
- [ ] Cold load under target on the mid tier
- [ ] Backgrounding pauses and resumes with no state lost

### Accessibility
- [ ] Redundant encoding: nothing critical carried by one channel
- [ ] Contrast measured from rendered pixels; greyscale playable
- [ ] `prefers-reduced-motion` honoured without losing information
- [ ] **EAA / EN 301 549 posture documented** if selling into the EU
      (`game-accessibility-audit`)

### Legal and compliance
- [ ] Child-audience determination made **on appeal and actual audience**, not
      intent (`game-legal-compliance`)
- [ ] Privacy policy accurate and matching what the code does
- [ ] Store data-safety declarations match reality
- [ ] Age rating questionnaire answered accurately
- [ ] Randomised-reward disclosures, odds and parental controls, if applicable
- [ ] Third-party asset licence manifest complete — **including fonts**
- [ ] Trademark checked on the title

### Commercial
- [ ] Monetisation live and tested end to end, including failure paths
      (`game-monetization-design`)
- [ ] Purchase restore / entitlement recovery works
- [ ] LTV vs CPI modelled; acquisition route decided (`game-growth-listing`)

### Growth
- [ ] Store listing assets tested — icon at real size in a competitor grid
- [ ] Share artifact exists and produces something comparable
- [ ] Install/PWA path works where relevant
- [ ] Listing localised for target markets (`game-localization`)

### Operations
- [ ] Telemetry live and **verified end to end** — events arriving, dashboards
      reading correctly (`game-telemetry-plan`)
- [ ] Crash and error reporting live
- [ ] Alerting configured with thresholds and a recipient
- [ ] Support channel exists and someone owns it
- [ ] **Rollback tested**, not just documented
- [ ] Server capacity and rate limits sized for the launch spike

**The verdict is one of three:** GO, GO WITH KNOWN ISSUES (named, owned, dated),
or NO-GO (with the single blocking item stated). "Mostly ready" is not a verdict.

---

## Part 2 — Rollout

**Never ship to everyone at once if the platform lets you avoid it.**

1. **Internal / TestFlight / closed track.** Does it install and run.
2. **Soft launch — a small market, or a web portal.** This is where you get D1/D7
   on strangers, which is the number every subsequent decision depends on.
3. **Staged rollout**, 1% → 5% → 20% → 100%, with a **hold criterion at each
   step**: crash-free rate, D1, and a store-rating floor.
4. **Full launch.**

Write the hold criteria before starting the rollout. A staged rollout with no
stopping rule is just a slow launch.

---

## Part 3 — The first week

### Watch, in priority order

| signal | check | act if |
|---|---|---|
| Crash-free rate | hourly day 1, then daily | drops below 99.5% |
| D1 retention by version | daily | below your pre-registered bar |
| Store rating and review text | daily | rating falls, or a theme repeats |
| Funnel drop-off by screen | daily | a step shifts against soft-launch |
| Error rate by label | hourly day 1 | any new label appears |
| Revenue per DAU | daily | diverges from model |
| Support volume by topic | daily | one topic dominates |

**Review text is the highest-information, lowest-effort signal in the list.**
Read every one for the first week. Players describe the defect and the emotion
together, which is a combination no dashboard produces.

### Player support

- **One channel, clearly signposted in-game.** An email address is enough at
  small scale; what matters is that it exists and is answered.
- **Templates for the top five issues** — but read each message before sending
  one. A templated reply to a novel problem is worse than a slow one.
- **A known-issues page** you actually update. It converts a stream of duplicate
  reports into one link.
- **Log every support contact against a topic.** Support volume by topic is a bug
  tracker with priorities already attached.

### Community

- **Answer early, answer honestly, and say what you do not know.** The first week
  sets the tone for everything after.
- **Never argue with a review.** Fix the thing or explain the constraint.
- **Say when a fix ships**, and name the version. A promise with no follow-up is
  worse than silence.
- **A changelog needs a content policy.** Only what the player controls belongs in
  it: what their input does or is worth, and how the thing runs. **Not what the
  content will do** — spawn rules, difficulty ramps and thresholds are knowledge
  the game asks players to earn, and publishing them is a strategy briefing. The
  test is not "is it interesting" but **who acts on it**.

### Incidents

Write this down before you need it:

```
Detection   → what alerts, at what threshold, to whom
Triage      → severity, using the same taxonomy as QA
Comms       → who says what, where, within how long
Mitigation  → rollback, feature flag, or server-side config
Resolution  → the fix, and the check that stops the recurrence
Post-mortem → blameless, written, with one process change
```

Two rules that hold generally: **communicate before you have a fix** — players
forgive a problem acknowledged far more than one ignored — and **every incident
should produce a check**, or you have paid for the lesson without keeping it.

---

## Output format

```
## Launch readiness — <game>, <version>, <date>

**Verdict: GO / GO WITH KNOWN ISSUES / NO-GO**
**Blocking item (if any):** <one line>

| area | status | evidence | owner |
|---|---|---|---|
| Product | | | |
| Quality | | | |
| Performance | | | |
| Accessibility | | | |
| Legal | | | |
| Commercial | | | |
| Growth | | | |
| Operations | | | |

**Known issues accepted:** <list, each with owner and date>
**Rollout plan:** <stages, with hold criteria>
**Rollback:** tested on <date> by <whom>
**Week-one watch list:** <signals and thresholds>
**On call:** <who, when>
```

## Common failure modes

- **Launching to 100% because staged rollout felt like overhead.**
- **A rollback documented but never tested**, which is the same as none.
- **Telemetry that was never verified end to end.** Launch day is a bad time to
  discover the events are not arriving.
- **No support channel**, so the only route is a public review.
- **Shipping without a reason to return**, then reading the retention number as a
  verdict on the game.
- **Treating launch as the finish line.** It is the first day you have real
  information, which is when the actual work starts.
