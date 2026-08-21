# The plan, and the gates that can stop it

This project exists to answer one question the predecessor never asked: **does
anyone want to play this twice?** Everything below is arranged so that question
gets answered as early and as cheaply as possible, and so that a "no" is
recognisable rather than absorbed.

Each milestone has a **gate**: a number decided *before* the work, not after. A
gate written afterwards is a rationalisation — the whole reason a project's
negative results are trustworthy is that its bars were set in advance.

---

## M0 — The swing exists and it is exact
**About a week.**

- `determinism.ts`, `rng.ts`, the banned-identifier test, workspace scaffolding.
- `sim.ts` with the swing physics exactly as `BRIEF.md` specifies: latch,
  fixed-angle rotation with per-frame renormalisation, tangential release.
- A headless harness that runs a fixed input array and prints the resulting path.

**Gate.** Run the same input twice on two different Node versions and get
byte-identical paths. Then run a 90-second synthetic run and confirm the tether
unit vector has not drifted in magnitude.

**If the renormalisation is not holding, stop and fix it here** — a determinism
bug found at M0 costs an hour and the same bug found at M4 costs a fortnight.

---

## M1 — It is playable and it is on a phone
**About a week.**

- A canvas renderer: player, anchors, tether, bars, the arc you would take.
- A build producing one self-contained offline HTML file.
- Runtime error surfacing and local storage in from the start.
- Play it on a real phone. Not an emulator.

**Gate — and it changed, because the original one stopped being able to fail.**

It used to ask whether three strangers work out what the button does inside ten
seconds. With a grapple they will, instantly — and that proves nothing except
that the mechanic is familiar, which `COMPETITION.md` establishes is the problem
rather than the evidence. A gate that cannot fail is not a gate.

The replacement, which can:

> Hand it to three people **who have played Stickman Hook** — a game with 200M+
> downloads that made this exact control scheme canonical. After two minutes, can
> they name, unprompted, **one thing this does that that one did not?**

If nobody can, the game has no reason to exist and no amount of polish will
create one. Worth knowing in week two rather than month six.

**Which means M1 has to make the differences visible, not merely present.**
Spent anchors and the release-angle tradeoff are both in the physics today and
neither is legible: a player cannot see an anchor is consumed until one fails to
catch, and cannot see the height/lateral tradeoff at all. If they are the answer
to the gate above, M1 has to draw them.

---

## M2 — Greed has a downside, and it is measurable
**About two weeks.**

- Graze scoring, chain multiplier, distance base.
- A persona harness: modelled skill tiers with a reaction-time model.
- The anti-spam efficiency gate.
- A latch-radius sweep.

**Gates, all three:**

| gate | bar | why |
|---|---|---|
| Anti-spam | a masher scores **< 0.95×** a player reading the track | the only lever that ever bit a masher in the predecessor |
| Greed does not saturate | score-vs-latch-radius has an **interior maximum**, not a plateau | the entire thesis — see `PREDECESSOR.md` A3 |
| Skill spread | expert median **≥ 2.5×** novice median | caught a forgiveness mechanic that would have flattened the curve |

**If greed saturates here, the pivot has not delivered its one promised
improvement.** Say so out loud, write down the numbers, and decide deliberately
whether to continue — do not tune until the check goes quiet.

---

## M3 — The first session is designed
**About two weeks.**

- Menu with **Play first, always**. Time-to-first-tap under five seconds.
- Teaching inside the opening 15 seconds of the first run.
- Local-only metrics instrumenting every screen before Play.
- Death screen: score, personal best, near-miss delta *only when the gap is
  small*. Personal best drawn on the track.
- Local day streak and three rotating daily objectives.
- Browser checks at **four viewport heights** from the first UI commit.

**Gate.** Five to eight testers. Measure, do not ask: median time-to-first-tap,
share who reach a second run unprompted, share who reach a fifth.

---

## M4 — Feel
**One week, and do nothing else in it.**

A full milestone on purpose. Feel is the single biggest reason players keep
playing and it must be tested early rather than bolted on — and **under this
architecture it is free**: the renderer is outside the deterministic sim, so none
of it invalidates a replay, bumps `CONFIG_VERSION` or needs a mirrored port.

- Latch impact, release snap, arc trail, graze flash, death weight.
- Audio that escalates with the chain.
- Haptics — **and a plan for iOS, where `navigator.vibrate` does not exist.**
  Decide whether to compensate visually or accept the gap; do not discover it at
  playtest.

**Gate.** A/B the same build with feel on and off in front of testers. If nobody
can tell, the implementation is wrong — not the theory.

---

## M5 — Strangers
**Two weeks, and this is the milestone the project exists for.**

- PWA manifest, install prompt, share card built on the daily seed.
- Server deployed, leaderboard live.

> **These two may need to move earlier — see `COMPETITION.md`.** They are placed
> here on the reasoning that retention machinery follows a working loop. But the
> shared daily seed plus a replay-verified board is the *only* differentiator
> that survived the competitive review, and a differentiator is not a retention
> garnish. If M1's gate comes back "no, I can't name a difference", the answer is
> probably to pull the daily and the board forward rather than to polish.
- **Publish to the web game portals.** The build is already one self-contained
  offline file, which is exactly what that channel wants. Poki reports around
  100M monthly actives; portal revenue share runs 50–80%.
- Browser checks wired into the dispatchable CI job (see `HANDOFF.md` on why
  CI is dispatch-only and the pre-push hook is the real gate).

**The gate that decides the project:**

| day-1 retention | verdict |
|---|---|
| **> 25%** | the loop works. Build the meta-layer out and keep going. |
| **15–25%** | close. One more cycle on M3 and M4, then re-measure. |
| **< 15%** | the loop does not hold strangers. Stop and reconsider — and this time with the number the predecessor never had. |

For calibration: hypercasual averages **under 25% D1** and often **under 10% D7**;
hybridcasual, the category that added light progression, runs **30–35% D1** and
about **20% D7**.

---

## M6 — Only if M5 clears
**Open-ended.**

Meta-layer proper, authored set-pieces, a second implementation of the sim if the
leaderboard is worth defending, phone builds.

**Nothing in M6 starts before M5's number exists.** That sequencing is the whole
lesson carried over: the predecessor built a byte-identical mirror and a
replay-verifying server to protect a leaderboard that no measured player had ever
climbed.

---

## Running discipline

- **Every gate number is written down before the work, not after.**
- **Every check is control-tested**: confirm it fails when the behaviour is
  removed. If a check goes red for an obviously correct change, suspect the check
  first.
- **Every rejected idea goes in `REJECTED.md` with its measurement.** It was
  started empty deliberately — a log begun late omits the first failures, which
  are the ones that repeat.
- **Cap the documents.** No design doc over 400 lines; a handoff readable in one
  sitting.
- **Aim work at where players are.** Check every proposed change against the
  depth at which it first becomes possible, and against the persona medians.
