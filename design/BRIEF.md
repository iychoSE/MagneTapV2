# The game

A daily grappling-hook course for portrait mobile. You get a fixed budget of
anchors and one question: **how far can you get with them?**

You fall. Your line catches the next anchor by itself. You swing, and you choose
where to let go — and where you let go decides whether you leave with height or
with distance, because one release cannot buy both. **That is the only decision
in the game, and it repeats.**

> **The hook fires itself. You only choose where to let go.**

**Nothing is timed.** The world waits while you decide. Everyone plays the same
course today, and the leaderboard is replay-verified — the server re-runs your
run rather than believing your score.

See `DIRECTION.md` for why real-time, endless scoring and single-player were all
dropped, and what each one bought.

## Why a grapple, and not a magnet

The mechanic did not change when the theme did — **there was never any magnetism
in the simulation.** No polarity, no attraction, no field: the sim models a point
on a rotating tether and a ballistic arc, and the word "magnetic" was doing
nothing but sitting in the prose. The retheme cost one string.

What the grapple BUYS is the thing this whole project exists for: removing what
a player has to recall. Three rules that a magnet needed a sentence to explain
now explain themselves from the picture.

| rule | as a magnet | as a rope |
| --- | --- | --- |
| `LATCH_RANGE` — you can only reach so far | "the field has a radius" | a rope is only so long |
| a spent anchor cannot be taken twice | needs a reason inventing | the hook tore it out |
| **exit speed rises with tether length** | needs `v = ω·r` taught | anyone who has been on a swing knows a longer rope carries further |

That last row matters most. Exit speed scaling with radius **is** the risk/reward
economy of this game, and under the magnet it was a fact the player had to be
taught. On a rope it is something they already believe before they start.

The code needed no renaming either: `latch`, `anchor` and `tether` were already
the right words. Only the seed namespace and the package name changed.

---

## Why this shape

Two properties, and both are structural rather than tuned. See
`PREDECESSOR.md` for the measurements that make them worth chasing.

**A pendulum has no recall cost.** Every human body understands a swing before
any human mind does. The correct action is not derived from a rule, it is
*visible*: the tether is drawn on screen, the arc is drawn on screen, and the
question is only ever "here, or a little further round". You can be wrong about
where. You cannot be wrong about what the game is asking.

**And with the clock gone, being wrong is a decision rather than a reflex.** The
predecessor's fatal defect was comprehension load — a rule that had to be
recalled under time pressure. Remove the pressure and the load goes with it,
which is why this shape can afford a mechanic with real depth in it.

**Greed cannot saturate, because reaching is the trajectory.** Latch further out
and you leave faster and travel further — and the arc is wider, it takes longer
to come around, and you have less time to set up the next anchor. Graze a hazard
for points and you have spent survival margin to do it. Neither can flatten into
"always reach as far as you like", because both change where you physically end
up rather than what you are paid.

---

## The control

> **Built and revised against the build, not yet against a person.** Three
> things in this section were changed by implementing them — see the notes
> below. It still needs a stranger before it is believed.

**The run is a sequence of untimed choices. Time advances only when you commit
one.**

| you are | what you see | what you do |
| --- | --- | --- |
| **airborne** | your flight, and the hook reaching for the next anchor | nothing. It fires by itself. |
| **latched** | the swing circle, **the trajectory you would leave on**, and **where that trajectory ends** — a ring if you catch, a cross if you die | drag round the arc to move the release point; lift to commit |

**Choosing when to throw was removed after it was built and measured.** At the
shipped anchor pitch and reach there is almost always exactly one catchable
anchor, so the tap cost an action and settled nothing. Removing it left one
decision repeated, which is the sharpest form the thesis can take.

**A release always produces flight.** The hook needs `RELATCH_COOLDOWN` frames to
re-arm, because without it a release taken near another anchor re-caught on the
very next frame — the player swapped anchors and bought nothing.

**The drawn flight ends where something actually happens to it.** A fixed-length
arc showed the shape of the trade but never its outcome, and height against
distance is not a decision if you cannot see where you land.

Still one thumb. Still the whole screen. Still no buttons, no swipes and no
second input. What changed is that **the world waits**, so every decision is
made with as long as the player wants.

**The drawn exit trajectory is the single most important thing on screen.** It is
what makes the height-versus-distance tradeoff visible, and that tradeoff is the
game. `COMPETITION.md` notes it was invisible before; this is the fix.

The governing rule is unchanged:

> Nothing may require the player to remember something the screen is not already
> showing.

Bind to `pointerdown` / `pointerup`, never to `click`. Latency matters less now
that nothing is timed, but a control that feels laggy still feels broken.

**Under the hood this emits exactly what the twitch version emitted** — a
strictly ascending array of integer frames. The simulation cannot tell the
difference, which is why this cost almost nothing. See `DIRECTION.md`.

---

## The objects

| | what it is | what it does |
| --- | --- | --- |
| **Anchor** | a ring on a post | latchable; the only thing a press can attach to |
| **Dead anchor** | a ring, dimmed, no post | in view but out of range or already spent |
| **Bar** | a solid bar across part of the track | kills on contact; grazes pay |
| **Gate** | two bars with an opening | a bar you must thread rather than avoid |
| **Drifter** | an anchor that slides laterally | a moving latch point |
| **Cutter** | a spinning blade | kills on contact — and severs your line if the tether sweeps across it |

**Shape carries the meaning: rings are for you, bars are against you.** Do not
add an object that is both.

The Cutter replaced a magnet-era "chargeplate" that repelled you while tethered.
It is a better object for the same slot: it threatens **the line** rather than
the player, which makes the tether itself something to steer, and it needs no
explaining — a blade near a rope is not a concept anyone has to be taught.

---

## The physics, precisely

All of this lives in `packages/sim` under the determinism rule (`+ − × ÷` and
`sqrt` only). The swing is specified here in that arithmetic because the obvious
implementation — `Math.cos`, `Math.sin`, `Math.atan2` — is banned, and
discovering that on day three is expensive.

### Airborne

```
vy = vy - GRAVITY            // per 1/120 frame
x  = x + vx
y  = y + vy
```

### Latching

On the frame the button goes down, pick the eligible anchor and freeze the
geometry:

```
A            = anchor position                  (deterministic pick; see below)
dx, dy       = P - A
r            = sqrt(dx*dx + dy*dy)              // sqrt is exact per IEEE-754
u            = (dx/r, dy/r)                     // unit vector, player from anchor
s            = sign(dx*vy - dy*vx)              // which way you were already going
```

`s` is the cross product of the tether and the current velocity. Taking the
existing direction of travel is what makes a latch feel like momentum being
captured rather than the player being snapped onto a rail. **Get this wrong and
the game feels broken in a way that is hard to name.**

**Eligible anchor** = within `LATCH_RANGE`, ahead of or level with the player,
not already spent this airborne phase. **Nearest wins; ties break by ascending
anchor index.** Write the tie-break down and test it — a tie broken by iteration
order is a replay divergence waiting to happen.

### Swinging

Rotate the unit vector by a **fixed angle per frame**, using two decimal
constants:

```
c   = SWING_COS              // literal decimal in the source. NOT Math.cos(θ).
sn  = s * SWING_SIN          // literal decimal in the source.

nx  = u.x * c - u.y * sn
ny  = u.x * sn + u.y * c

L   = sqrt(nx*nx + ny*ny)    // renormalise every frame
u   = (nx/L, ny/L)           // or the magnitude creeps over a long swing

P   = A + r*u
```

Six multiplies, two adds, one sqrt, two divides. Every operation is in the
allowed set, and the result is bit-identical on any IEEE-754 host.

Three things that are not obvious:

1. **The constants must be literals in the source, not computed.** Writing
   `const SWING_COS = Math.cos(TAU / 240)` puts an implementation-defined function
   into the deterministic path, and the value may differ in the last bit between
   engines. Compute it once, offline, paste the decimal, comment the angle.
2. **The renormalisation is load-bearing.** Repeated rotation by a fixed matrix
   drifts in magnitude. Over a 2-second swing that is invisible; over a 90-second
   run with fifty swings it is not — and it is exactly the kind of drift that
   diverges a replay only sometimes.
3. **Pick θ so a full revolution is a whole number of frames.** At 120 Hz,
   `θ = 2π/240` gives a 2-second revolution. Round numbers make every downstream
   check easier to write and every bug easier to see.

### Releasing

```
tangent = s * (-u.y, u.x)
v       = tangent * (SWING_SPEED_PER_UNIT_RADIUS * r)
```

**Exit speed is linear in the latch radius, by construction.** That single
multiply is the entire risk/reward economy of the game.

### The release angle is the game's central tradeoff — found, not designed

Discovered while writing the reference bot at M0, and recorded here because it
is the strongest evidence so far that this pivot was worth making.

Exit velocity is `spin * (-uy, ux) * omega * r`. So the point in the arc where
you let go decides how that speed is split between up and sideways:

| release nearer... | buys | costs |
|---|---|---|
| the top of the arc | **height** — the rising floor does not catch you | **lateral travel** — you cannot reach the next anchor |
| the side of the arc | **lateral travel** | **height** |

You need both. One angle has to buy both. **Every degree spent on one is taken
from the other, so it cannot saturate** — unlike a reward that is simply worth
more the harder you reach, which is the shape that failed in the predecessor
(`PREDECESSOR.md` A3).

Measured at M0: a bot releasing for maximum height managed **two latches before
dying, on every seed**. One that aims its release at the next anchor averages
**7.3**. Full write-up in `REJECTED.md`.

**Do not tune this away.** If a change makes one end of the arc simply better
than the other, the game has lost the thing it was built for.

### Angular speed and radius — the one decision to make early

The scheme above uses **one fixed angular speed for every radius**. That is the
recommendation: one rotation constant, exit speed linear in radius, and a
property the player can learn in two runs.

The physically faithful alternative is `ω = v/r`, which needs a different
rotation constant per radius. If you want it, **quantise the radius at latch time
into 6–8 bands, each with its own literal (cos, sin) pair.** Never compute
per-radius trigonometry at runtime. Quantised radii also give the player a
readable property — "close latch, tight fast swing" — instead of a continuum they
cannot feel the edges of.

Try fixed-ω first. Only reach for bands if play says the swing feels uniform in a
way that hurts.

---

## Scoring

**A fixed budget of anchors. Maximise distance. Unlimited attempts.**

The day is scored on your **best** run, and the number of attempts it took is
shown beside it as a badge. A skill game scored on one attempt measures variance
rather than skill — and "847m, first try" is then a second, harder achievement
layered on the same run at no extra cost.

```
score = floor(distance × DISTANCE_WEIGHT) + graze points
```

That is bounded (the budget runs out), comparable (everyone gets the same course
and the same budget today), and **not golf** — golf minimises strokes to a fixed
target; this maximises reach on a fixed allowance. The distinction matters,
because `DIRECTION.md` records that daily physics golf already ships.

- **Graze.** Passing within `GRAZE_RADIUS` of a bar without touching it pays,
  scaled by how close. A near miss activates reward pathways almost identically
  to a win, so this makes the near miss something the player *chooses*.
- **A spent anchor is gone.** The budget is the whole economy: every latch is a
  withdrawal, and the release angle decides what it bought.

**The anti-spam question changes shape and does not disappear.** With no clock
there is no mashing — but there is *exhaustive search*, a player who tries every
release point rather than reading the course. That is not cheating and it should
not be punished; it is how a beginner learns. **The gate is that it must not be
faster than judgement**, or the game is a chore. Measure it: if attempts-to-clear
*rises* with player tenure, search is beating reading and the design has failed.

---

## Difficulty

Escalate by **anchor scarcity and anchor placement**, never by speed — there is
no speed left to escalate with, which is a feature. The axes that remain all
scale indefinitely:

- a smaller anchor budget for the same distance
- anchors further off the natural line
- hazards placed so the tempting anchor is the dangerous one
- drifters, which move the latch point along a path you can see and must account
  for — a moving target is still a decision when nothing is timed
- the course simply being longer than the budget comfortably covers

---

## The daily course

**One course a day, the same for everybody, derived from the UTC date.** It is a
pure function of the date and the namespace string — see `GUARDRAILS.md` §2 for
why that string can never change once the first one has run.

**Every course stays playable forever.** Courses do not expire. That scarcity was
borrowed from Wordle, which needed it because a word puzzle has an *answer* and
an answer can be spoiled — whereas knowing where the anchors sit does not solve a
course, since executing the route is the whole game. So the archive is free
content, and **absence produces a backlog rather than a loss.** A player gone a
month comes back to thirty courses waiting.

**The share artifact is not a feature, it is the distribution.** A score
recruits nobody. A bounded result does:

```
Course 214 · 847m · 6 anchors
◉◉◉◯◉◉
```

**The marks must encode the shape of the run, not decorate the number.** Wordle's
grid worked because it showed how the struggle went while revealing nothing; a
bare distance does neither. Per-anchor efficiency as filled and hollow marks
carries the story and gives away no course layout.

Spoiler-free, one line, legible to someone who has never played. **Design it
before the leaderboard**, because the board retains players the share brings and
cannot bring any itself.

**Ghosts.** Having played, you can watch someone else's run of the same course
drawn beside yours. This is only trustworthy because replays are verified, and it
is the reason verification stops being anti-cheat infrastructure and starts being
the product. A ghost is a replay, not an account — the privacy stance is
untouched.

---

## The screens

Keep this small. The first session is the thing this project exists to test.

```
[ Today's course ]   <- the first thing, always, for everyone
[ Practice ]         <- unlimited, unranked, yesterday's courses
────────────
[ How to play ]      <- quieter. One screen, not a course.
[ Settings ]
```

**Play is never displaced.** Target **time-to-first-decision under five seconds**,
and instrument every screen before it so the drop-off is visible.

**Teaching happens in the first course, not before it.** The opening of every
daily has one generous anchor and no hazards, with the exit trajectory drawn. That
is the tutorial. Nothing is timed, so a player who stops to look at it loses
nothing — **which is a teaching advantage the twitch version could never have.**

**The run-over screen must name where the distance was lost, not just how much.**
*"You left 40m at anchor four"* sends the player away with an intention; a score
sends them away with a number, and only one of those survives a closed tab. This
is the step the whole return loop rests on.

It also shows the budget spent, the personal best and the share line. When the
gap to a better run is small, say so — *"7m short of your best"*. When it is
large, say something else; a delta always shown teaches players the readout is
decoration.

**Draw the personal best on the course.** A line to run at, visible in advance.

---

## What is deliberately not in v1

- **No second implementation of the sim, no engine host.** Add a mirror when
  there is a leaderboard worth defending. The TypeScript sim is the oracle.
- **No authored course library on day one.** Generate procedurally; author
  set-pieces once play tells you which shapes are worth authoring.
- **No accounts.** The privacy stance carries over intact; see `GUARDRAILS.md`.
- **No streaks or objectives before the share artifact works.** Retention
  machinery on a game nobody has shared is the predecessor's exact mistake in a
  new costume.
