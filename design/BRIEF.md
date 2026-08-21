# The game

A one-button grappling-hook runner for portrait mobile. The world scrolls. You
fall. You **hold** to throw your line at an anchor ring and swing around it, and
you **let go** to sling off along the tangent. A run lasts 20–90 seconds and the
restart is instant.

> **Hold to latch. Let go to fly.**

That is the whole control and the whole rule. There is nothing to remember.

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
question is only ever "now, or a moment later". You can be wrong about timing.
You cannot be wrong about what the game is asking.

**Greed cannot saturate, because reaching is the trajectory.** Latch further out
and you leave faster and travel further — and the arc is wider, it takes longer
to come around, and you have less time to set up the next anchor. Graze a hazard
for points and you have spent survival margin to do it. Neither can flatten into
"always reach as far as you like", because both change where you physically end
up rather than what you are paid.

---

## The control

**Press anywhere to latch. Release to fly.** That is the complete input surface:
no swipes, no buttons, no second input anywhere in a scored run.

A held input is acceptable here where a charge meter would not be. A charge meter
is invisible state the player must track; **a tether is drawn, continuously, as a
line between two objects.** The rule that governs both is:

> Nothing may require the player to remember something the screen is not already
> showing.

Bind to `pointerdown` / `pointerup`, never to `click` — worth roughly 50–100ms
against a tap-latency just-noticeable difference of about 69ms, which may be the
entire margin between "instant" and "laggy".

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

```
score = floor(distance × DISTANCE_WEIGHT) + graze points + arc points
```

Distance is the base, so a cautious run scores what it covered. The two bonuses
are where risk is priced, and both are continuous rather than binary:

- **Graze.** Passing within `GRAZE_RADIUS` of a bar without touching it pays,
  scaled by how close. A near miss activates reward pathways almost identically
  to a win, so this makes the near miss something the player *chooses* rather
  than something that happens to them.
- **Arc.** Carrying a swing further round before releasing pays a little. Keep it
  small — it exists to make a long committed arc feel like a decision, not to
  become the dominant strategy.

**Chain multiplier** climbs with consecutive clean anchor releases and resets on
contact or on a long airborne stretch with no latch.

**Ask the anti-spam question from day one.** Hold the bar that a mashing strategy
scores **below 0.95×** what a player reading the track scores. The natural defence
here is that holding is a commitment — a masher latches and releases instantly,
gets a tiny arc and a tiny exit speed, and goes nowhere. **Verify that rather than
assume it.**

---

## Difficulty

Escalate by **anchor scarcity and anchor placement**, not by speed.

Speed runs into a hard ceiling: past some pace a crossing stops being solvable at
all, and a project that puts its difficulty curve on speed has nothing left to
escalate with once it arrives. The axes here all scale indefinitely:

- fewer anchors per unit of distance
- anchors further off the natural line
- anchors that are spent after one use
- hazards placed so the tempting anchor is the dangerous one
- drifters, which move the latch point while you are deciding

---

## The screens

Keep this small. The first-session funnel is the thing this project exists to
test.

```
MAGNETAP
[ Play ]          <- the first thing, always, for everyone
[ Daily run ]
────────────
[ How to play ]   <- quieter. One screen, not a course.
[ Settings ]
```

**Play is never displaced.** Target **time-to-first-tap under five seconds**, and
instrument every screen before Play so the drop-off is visible.

**Teaching happens in the first run, not before it.** The opening 15 seconds of
every run has one generous anchor, no hazards, and the word HOLD under the
player. That is the tutorial. If a player needs more, offer it *after* their
first death, when they have a reason to want it.

**Run-over screen** shows the score, the personal best, and — when the gap is
small — the delta, phrased as a near miss: *"7 short of your best"*. When the gap
is large, say something else; a delta always shown teaches players the readout is
decoration.

**Draw the personal best on the track.** A line the player is running at, visible
in advance. It is the cheapest tension in the genre and costs nothing in the sim.

---

## What is deliberately not in v1

- **No second implementation of the sim, no engine host.** A byte-identical
  mirror exists to make replay verification trustworthy; building one before there
  are players is protecting an asset nobody has wanted yet. The TypeScript sim is
  the oracle. Add a mirror when there is a leaderboard worth defending.
- **No authored segment library on day one.** Generate anchors procedurally;
  author set-pieces once play tells you which shapes are worth authoring.
- **No meta-layer beyond a local streak and a daily seed** — but ship that much in
  v1, not later. It is the single largest retention gap a run-based game can have.
- **No accounts.** The privacy stance carries over intact; see `GUARDRAILS.md`.
