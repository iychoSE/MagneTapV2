# Already tried, already failed

**This log is empty on purpose, and starting it now is the point.** A
rejected-ideas log begun late omits the first six failures, which are exactly the
ones that come back around as fresh proposals six months later.

Read this before proposing anything. As it fills, most obvious ideas for this
game will be in here with a measurement attached.

---

## How to add an entry

When an idea dies — measured, prototyped, or argued down on a structural ground —
write it up here. An entry is worth keeping only if it carries **the reason**:

```
**<The idea, in a short phrase.>** What was proposed, in one or two sentences.

What was built or modelled, and what it measured. Numbers, not impressions.

Why that killed it — the mechanism, not just the result.

What would have to change for this to be worth reopening.
```

Group entries under a heading for the area they touch (scoring, objects,
teaching, presentation, anti-spam) so the file stays navigable as it grows.

## The rule that makes this useful

**None of these are permanently forbidden.** But re-proposing one as though it
were new wastes a conversation. So if you want to revisit one, say **which
measurement you think was wrong** or **what has changed**.

## What does *not* belong here

- Ideas nobody has tried. Those are a backlog, and a backlog is a different thing.
- Things that were cut for time. Note those as deferred, not rejected.
- Findings inherited from the predecessor project — those live in
  `PREDECESSOR.md`, so that this file stays a record of what died *here*.

---

## Scoring and economy

*(nothing yet)*

## Objects and physics

**Release at maximum height (the reference bot's first strategy).** The bot let
go when vertical exit speed peaked -- `spin * ux ~ 1` -- on the reasoning that
height is survival, since the rising floor is what kills you.

Measured: **two latches, then death, on every seed tried.** Never more.

The cause is geometry, not tuning. Exit velocity is
`spin * (-uy, ux) * omega * r`, so releasing for maximum vertical speed means
`uy ~ 0` and therefore `vx ~ 0`. You go straight up and fall straight back to
where you left. You gain height and *no lateral position at all* -- and the next
anchor is somewhere else across the track, so you can never reach it.

Replaced by a bot that projects the ballistic flight of a release-now and lets
go when that flight actually passes within reach of the next anchor. Same seeds:
**mean 7.3 latches, median run 7.6s, best 22 latches over 21.6s.**

Reopening this would need a track where anchors are vertically stacked, which is
a different game.

**What the failure was actually worth, and it is the most important thing
learned so far.** The strategy did not fail because it was badly tuned. It
failed because *the release angle is a genuine tradeoff and it had picked one
end of it*:

| release nearer... | buys | costs |
|---|---|---|
| the top of the arc | height, so the floor does not catch you | lateral travel, so you cannot reach the next anchor |
| the side of the arc | lateral travel | height |

**One angle has to buy both, and every degree spent on one is taken from the
other.** That cannot saturate -- which is precisely the property the predecessor
never had, where reaching further was always simply better past a modest budget.
It arrived out of the physics rather than being designed in, which is the best
kind of mechanic to find. See `PREDECESSOR.md` A3 for what it fixes.

## Shape of the game

**The endless real-time twitch runner.** The whole framing until August 2026: the
world scrolls at a pace you do not control, you react, a run lasts 20-90 seconds
and ends when you die.

What killed it was not a measurement in this repo -- it was `COMPETITION.md`.
Every differentiator claimed for the shape was already shipping: one-button
hold-to-swing (Stickman Hook, 200M+ downloads), auto-nearest anchor (Hook &
Swing), vertical climbing (Hang Line), a rising kill-floor (Hook Climber),
endless survival scoring (universal). Five for five.

**The mechanism, which is the part worth keeping.** Real-time was never written
down as a guardrail, so it was never argued with -- and it is the constraint that
closes the design space. It forces instant readability, instant readability
forces familiarity, and familiar one-button mechanics are exhausted. Every search
for "an unsaturated mechanic" was being run inside the one region guaranteed not
to contain one.

Two things it was silently costing:

- **The release-angle tradeoff was invisible.** The best thing this project has
  found happens in about eight milliseconds under a clock. The player never sees
  the decision they are making.
- **Comprehension load is a function of time pressure, not of strangeness.** The
  predecessor's fatal defect was a rule recalled under pressure. Remove the
  pressure and distinctive mechanics become affordable again.

Reopening this would need evidence that untimed play cannot hold attention --
which M1 and M3 are arranged to produce if it is true. See `DIRECTION.md`.

**Endless scoring died with it, separately and for its own reason.** An endless
run cannot produce a shareable result. Wordle's grid needed a finite puzzle; a
score counter yields a number that recruits nobody. Since the goal is reach and
the share artifact is the only distribution this project has, unbounded runs were
not survivable regardless of the twitch question.

## Presentation and pacing

**Drawing the outcome of a release (the ring/cross marker).** M1 drew the flight
and terminated it on a marker saying whether that release caught an anchor or
killed you. It was built to answer "you cannot judge a trade whose landing you
cannot see", and it does answer that -- but it also hands the player the answer.

Owner played it: **"boring and not something I find wanting to continue to
play."** Measured immediately afterwards, on 9 swings across 8 seeds:

| measurement | result |
| --- | --- |
| share of the arc where a release catches something | **42%** |
| distinct anchors reachable per swing | 1.67 |
| window on the NEAREST anchor | ~95 frames |
| window on the FURTHER anchor | **3-29 frames** |
| height gained by taking the further one | **19.3 units mean** |
| swings where the further anchor has the narrower window | **5 of 5** |

**The mechanic is not flat. The presentation flattened it.** There is a real
exclusivity tradeoff sitting in the physics -- a safe catch with a 95-frame
window, or a greedy one worth ~19 units more through a window 10-30x narrower,
and taking one forecloses the other. That is the tradeoff-by-construction shape
`game-design-review` says is the only one that survived its gates in the
predecessor.

Three things destroyed it, in order of severity:

1. **The window narrowness WAS the price, and untimed play refunds it.** A
   3-frame window is frightening under a clock and free when you can scrub the
   arc at leisure. Dropping real-time did not merely remove arousal; in this
   mechanic it removed the entire cost of greed.
2. **The outcome marker converts judgement into lookup.** With the answer drawn,
   optimal play is: scrub until a ring appears, let go. 42% of the arc satisfies
   that, so it always succeeds and never requires reading anything.
3. **Nothing prices the safe option.** `ANCHOR_BUDGET` binds on one seed in five,
   so spending an extra anchor on the easy catch costs nothing. Greed with no
   downside, which is `PREDECESSOR.md` A3 arriving again in a new costume.

Reopening the outcome marker as drawn would need a reason to believe the player
can judge reachability without it. Showing the ARC without the verdict is not
the same proposal and is not rejected here.

**What replaced it, and what that measured.** The arc is still drawn, at a fixed
length from the pure ballistic projection so its endpoint marks nothing, and the
budget dropped 8 to 5 so spending an anchor on the easy catch costs something.
Playing a whole run twice on the same course, once always taking the nearest
reachable anchor and once always the furthest:

| | timid | greedy |
| --- | --- | --- |
| mean distance over 8 courses | 222m | **296m** |
| courses where the policy wins | 2 of 8 | 6 of 8 |

**Greed pays 1.34x on average and is wrong a quarter of the time.** That is a
decision -- there is no dominant policy and which one is right depends on the
course in front of you. Before, greed had neither a reason nor a downside.

Whether it is FUN is a separate question and still unanswered. This says only
that the systems-level defect is gone.

**No playback at all. Committing jumped the state.** From M1 until now, letting
go advanced the simulation straight to the next decision point. The avatar never
travelled: you dragged, you lifted, and you were somewhere else.

Owner, second report: **"Boring interaction, no animation, confusing and not
intuitive, design is bad."** Four complaints, one defect. A game whose entire
subject is a trajectory never once showed a trajectory being flown.

It came directly from dropping real-time. Removing the clock removed *time*, and
with it any notion of playback -- a consequence nobody noticed because every
check measured state rather than motion, and state was always correct.

Replaced with: deliberate untimed, then WATCH IT HAPPEN. The swing carries round
to the release point, the tether snaps, the flight arcs away with a trail, and
the catch lands with a flash and five frames of hitstop. Measured at ~134
animated frames per decision, about 2.2 seconds. Tap to skip, because an
impatient player must never be made to sit through an animation they have
already understood.

`verify:browser` now samples the avatar's position across a flight and requires
a real path, control-tested against the jumping version. Asserting the phase
existed would have passed on a playback that renders one frame and stops.

**The lesson is about the checks, not the animation.** Sixty-seven checks were
green on a build with no motion in it, because every one of them asked whether
the state was right and none asked whether anything moved.

## Teaching and onboarding

*(nothing yet)*

## Presentation

*(nothing yet)*

## Anti-spam

*(nothing yet)*
