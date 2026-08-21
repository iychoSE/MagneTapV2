# The field, and where this actually stands

Researched August 2026, after the grapple retheme, because the question
"is this concept saturated?" had not been asked before the mechanic was chosen.

**It should have been. The answer is yes, comprehensively, and it invalidates
most of the case made for the pivot.** This document records that honestly,
because a differentiator that does not survive contact with the store listings
is worse than no differentiator — it is a false sense of safety.

---

## What is already shipping

| game | what it is | why it matters here |
| --- | --- | --- |
| **Stickman Hook** (Madbox, 2018) | one-tap hold-to-swing, physics ragdoll | **200M+ downloads. #1 worldwide on both stores within two months.** It made this control scheme canonical. |
| **Hook & Swing / Endless Hook** | tap to shoot your rope **at the nearest point**, release to let go, endless survival | **This is Latchline's exact control scheme and scoring model.** Auto-nearest anchor was the thing this project treated as its simplification. It ships already. |
| **Hang Line: Mountain Climber** (Yodo1) | grappling hook, **vertical** climbing, hazards, endless mode | Kills "vertical is distinctive". |
| **Hook Climber** | grappling hook, vertical cave, **rising lava** | Kills "a rising kill-floor is distinctive". |
| Swing Master, Rope City, Swing Loops, Rope Swing 3D, Grapple Swing Hero, Grapple Hook Hero, Hanger, Pixel Rope, Swing Monkey | the long tail | Several advertise "intuitive one-tap controls" in the store copy. |

## Every differentiator this project claimed, checked

| claimed | status |
| --- | --- |
| One-button hold-to-swing | **taken** — Stickman Hook and roughly ten others |
| Auto-nearest anchor, no aiming | **taken** — Hook & Swing does precisely this |
| Vertical climb rather than horizontal | **taken** — Hang Line, Hook Climber |
| Rising floor as the failure condition | **taken** — Hook Climber |
| Endless survival scoring | **taken** — universal in the genre |

**Nothing on that list survives.** The retheme was argued on the grounds that a
rope needs no explaining. That is true, and it is *why* the space is crowded:
readability is the entry ticket here, not an advantage. Two hundred million
people have already been taught this control scheme by someone else.

**And the irony is worth stating plainly, because it is the lesson.** The magnet
was distinctive and hard to learn. The grapple is easy to learn and generic. The
pivot traded uniqueness for readability without anyone checking what readability
was worth in this particular market — which is the exact failure
`.claude/skills/game-growth-listing` warns about: building first and thinking
about distribution afterwards.

---

## What actually survives

Three things, and only one of them is a mechanic.

**1. Spent anchors, and scarcity as the difficulty axis.** No competitor found
uses this. Every one of them lets you re-grab freely, so the skill is momentum
management. Here an anchor is consumed, which makes the question *route planning
under a clock* rather than *keep your swing going*. Real, uncommon, and small —
a wrinkle, not an identity.

**2. The release-angle economy.** Exit velocity is `spin × (-uy, ux) × ω × r`, so
the release point splits one speed between height and lateral travel, you need
both, and every degree spent on one is taken from the other. It cannot saturate.
This is what makes the game *good* and it is invisible in a store listing. Depth,
not positioning.

**3. The deterministic, replay-verified, shared-daily leaderboard.** The client
sends the frames it pressed; the server re-runs them through byte-identical
physics and derives the score itself. Everyone plays the same track each day.

**Number three is the only defensible position on this list**, and it is not a
mechanic at all. Nothing in hypercasual does verified leaderboards — the genre's
boards are self-reported and everyone knows it. A daily shared seed plus a board
that cannot be faked is a **competition product** that happens to use a swing,
rather than a swing game that happens to have a board.

That reframes the pitch from *"another rope game"* to *"the daily swing where
the leaderboard is provably real."*

**The reversal is worth recording.** The predecessor's replay-verification
architecture was written up in the original teardown as **premature
infrastructure** — anti-cheat built to protect a leaderboard nobody had climbed,
and one of the strongest criticisms made of that project. It is now the only
part of this product that a competitor cannot trivially copy, because copying it
means rebuilding a deterministic simulation and a replay server rather than
reskinning a physics toy. The criticism was correct about the *sequencing* and
wrong about the *value*.

---

## What this changes

**The M1 gate is no longer a real gate.** It asked whether three strangers work
out what the button does inside ten seconds. With a grapple they will, instantly
— and that now proves nothing, because it proves only that the mechanic is
familiar, which is the problem rather than the evidence.

**Replace it.** The question that can still disprove this project is:

> Hand it to three people **who have played Stickman Hook**. After two minutes,
> can they say — unprompted — one thing this does that the other did not?

If nobody can, the game has no reason to exist and no amount of polish will
create one. That is a gate that can fail, which is the only kind worth having.

**And the differentiation has to be built, not claimed.** Spent anchors and the
release-angle economy exist in the physics today but are not *legible* — a player
cannot see that anchors are consumed until one fails, and cannot see the angle
tradeoff at all. M1 and M2 have to make both visible, or the game reads exactly
like its competitors and the depth never surfaces.

**The daily and the board have to arrive earlier than planned.** They are
currently M5, on the reasoning that retention machinery comes after the loop
works. If they are the differentiator, they are not a retention garnish — they
are the product, and the first stranger test should include them.

---

## The options, honestly

**A. Keep the swing; differentiate on the competition layer.** Cheapest, uses
what is already built, and the moat is real because it is architectural. The risk
is plain: a familiar mechanic means competing on execution and positioning
against a game with 200M downloads of head start. *Recommended.*

**B. Change the mechanic again.** Expensive, and the space of readable one-button
arcade mechanics is thoroughly mined — the most likely outcome is landing on
something equally crowded, having spent another cycle.

**C. Deliberately choose a strange mechanic and pay the learning cost.** This is
the magnet, restated. It reopens the recall-cost defect the pivot existed to fix,
and that defect was measured rather than assumed.

The honest summary: **there is no unsaturated readable mechanic waiting to be
found.** Accepting a familiar one and winning on the layer above it is the normal
way games in crowded genres succeed, and it is what the architecture here is
already unusually well suited to.
