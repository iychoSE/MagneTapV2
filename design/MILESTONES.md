# The plan, and the gates that can stop it

**The goal is reach** — lots of people playing it. `DIRECTION.md` records that
decision and the three constraints dropped to serve it.

Each milestone has a **gate**: a number decided *before* the work, not after. A
gate written afterwards is a rationalisation — the whole reason a project's
negative results are trustworthy is that its bars were set in advance.

**Ordered so the cheapest disproof comes first.** The most expensive mistake
available is finding out in month six something that was knowable in week two.

---

## M0 — The swing exists and it is exact ✅ **done**

`determinism.ts`, `rng.ts`, the banned-identifier test, the swing physics, a
headless harness, a reference bot.

**Gate: met.** Byte-identical traces from identical input; tether magnitude drift
1.1e-16 over 10,800 frames against a control at 1.4e-13; exit speed exactly
`ω·r`; 17 checks, every one control-tested.

**And it produced the finding the project now rests on** — the release angle buys
height or lateral travel and never both. See `REJECTED.md`.

**M0 survives the pivot intact.** The simulation cannot tell a reflex from a
deliberation, so dropping real-time cost it nothing. See `DIRECTION.md`.

---

## M1 — It is untimed, it is drawn, and the tradeoff is visible
**About two weeks.**

- A course end, so a run is bounded. `CONFIG_VERSION` bump.
- A canvas renderer: player, anchors, spent anchors, tether, hazards.
- **The exit trajectory drawn live as you drag round the arc.** This is the
  milestone. Everything else here is support.
- The untimed input grammar from `BRIEF.md` — drag round the arc, lift to commit.
  **The airborne tap was built, measured and removed**: there is almost always
  one catchable anchor, so it settled nothing.
- **A release must always produce flight** (`RELATCH_COOLDOWN`), and the drawn
  flight must end on a real outcome — a catch or a death — or the trade has no
  visible consequence.
- One self-contained offline HTML file. Play it on a real phone, not an emulator.
- **Unlimited attempts, best run scored, attempt count shown.** Small, and it
  changes what the whole game measures.
- **The run-over screen names where distance was lost.** The return loop rests on
  this one line; it is not polish.

**Gate, both halves:**

> **1.** Three people who have played Stickman Hook. Two minutes each. Can they
> name, unprompted, one thing this does that that one did not?
>
> **2.** Three people who have played nothing. Do they discover, without being
> told, that letting go earlier trades distance for height?

Half one tests whether it has a reason to exist. Half two tests whether the
reason is *legible*, which `COMPETITION.md` establishes is a separate question
and the one the predecessor kept failing.

**If half one fails**, the mechanic is not the differentiator and the daily plus
the board have to carry the whole product — decide that deliberately.
**If half two fails**, the drawing is wrong, not the physics. Redraw before
building anything on top.

---

## M2 — A bounded run produces something worth sending someone
**About a week.**

- Fixed anchor budget, distance scoring, graze.
- **The archive: every past course permanently playable.** Nearly free, and it is
  the content strategy rather than a convenience — without it the game offers
  about sixty seconds a day.
- **Suspend and resume mid-run.** The state is a seed plus an integer array.
- Run-over screen, personal best, personal best drawn on the course.
- **The share line**, encoding the run's shape rather than its number — a bare
  distance recruits nobody, and this gates the gate below.

**Gate.** Of testers who finish a run, **at least one in three sends the share
line to somebody** without being asked to.

**This number is not calibrated and I am saying so rather than inventing
authority.** Published benchmarks exist for retention and eCPM; none was found
for organic share rate on a daily puzzle. One in three is a judgement drawn from
how Wordle-likes behaved, and **the first real measurement replaces it.** Record
what it turns out to be.

**If it fails:** stop. Reach is the goal, the share artifact is the only
distribution this project has, and a daily nobody sends anyone is a diary.

---

## M3 — The daily is live and the board cannot be faked
**About two weeks. This is the milestone the project exists for.**

- Daily course from the UTC date. Practice mode on past courses.
- Server deployed, replay verification live, leaderboard.
- **Ghosts** — watch another player's run of today's course beside your own.
- PWA manifest and install prompt.

**Gate.**

| day-1 return | verdict |
|---|---|
| **> 30%** | the daily holds people. Build out and push on distribution. |
| **20–30%** | close. One cycle on M2 and M4, then re-measure. |
| **< 20%** | the loop does not hold strangers. Stop and reconsider — with the number the predecessor never had. |

For calibration: hypercasual averages **under 25% D1** and often **under 10% D7**;
hybridcasual runs **30–35% D1** and about **20% D7**. A daily should beat
hypercasual or it is not earning its format.

---

## M4 — Feel
**One week, and do nothing else in it.**

**Under this architecture feel is free** — the renderer sits outside the
deterministic sim, so none of it invalidates a replay, bumps `CONFIG_VERSION` or
needs a mirrored port.

- Latch catch, release snap, the trajectory line's behaviour under the thumb,
  graze flash, the weight of running out of budget.
- Haptics — **and a plan for iOS, where `navigator.vibrate` does not exist.**
  Decide whether to compensate visually; do not discover it at playtest.

**Gate.** A/B the same build with feel on and off in front of testers. If nobody
can tell, the implementation is wrong — not the theory.

---

## M5 — Distribution
**Two weeks.**

- **Publish to the web game portals.** The build is already one self-contained
  offline file, which is exactly what that channel wants. Poki reports around
  100M monthly actives; portal revenue share runs 50–80%.
- Store listing work per `.claude/skills/game-growth-listing` — and **re-screen
  the competitive field and the name before anything goes public.**
- Browser checks at four viewport heights wired into the dispatchable CI job.

**Gate.** Portal acceptance, and a first-week retention curve that does not fall
below the M3 bar with strangers arriving cold rather than handed a phone.

---

## M6 — Only if M5 clears
**Open-ended.** Streaks, objectives, authored set-pieces, a second sim
implementation if the leaderboard is worth defending.

**Nothing in M6 starts before M5's number exists.** That sequencing is the whole
lesson carried over: the predecessor built a byte-identical mirror and a
replay-verifying server to protect a leaderboard no measured player had climbed.

---

## Running discipline

- **Every gate number is written down before the work.** Where a number is a
  judgement rather than a benchmark, say so — see M2.
- **Every check is control-tested**: confirm it fails when the behaviour is
  removed. If a check goes red for an obviously correct change, suspect the check.
- **Every rejected idea goes in `REJECTED.md` with its measurement.**
- **Cap the documents.** No design doc over 400 lines.
- **Re-screen the market before each public step.** `COMPETITION.md` exists
  because that was skipped once already.
