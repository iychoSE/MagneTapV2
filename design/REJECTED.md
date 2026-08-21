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

## Teaching and onboarding

*(nothing yet)*

## Presentation

*(nothing yet)*

## Anti-spam

*(nothing yet)*
