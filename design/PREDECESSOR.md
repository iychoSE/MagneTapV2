# What the predecessor taught

The first MagneTap was a one-button magnetic *polarity* runner, built to an
unusually high engineering standard and measured unusually thoroughly. Its
architecture, accessibility system and measurement discipline are why this
project starts where it does rather than at zero.

This document records **what it learned**, so those lessons do not have to be
paid for twice.

> **A note on what is and is not here.** The predecessor is a private repository
> and this one is public, so findings below are stated as *rules* rather than as
> the other project's internal segment names, constant names or exact tuning
> ratios. The full-fidelity version, with every number and file reference, lives
> in the private repo under `seed/`. If you are working with both checked out,
> read that one — it is more useful and it is more specific.

**None of this is permanently forbidden.** If you want to revisit one, say
**which measurement you think was wrong** or **what has changed**. That is the
rule the predecessor used and it worked.

---

## A. The three that matter most

### A1. A mechanic that does not change how the avatar MOVES is invisible

Three scoring mechanics were built, shipped behind a menu button and played by
real testers. One paid in points after a pickup. One paid in permission that was
almost never withheld. One changed how far you could reach for something optional.

All three drew a clear indicator. All three were reported by testers as doing
nothing they could perceive, in almost the same words each time.

> In a game whose vocabulary is one object moving, a mechanic that does not
> change the movement is invisible — however carefully it is drawn.

**Apply it like this:** if the mechanic were switched on and off silently, would a
player notice from the motion alone? "They would see the meter change" is a no.

This is the single best reason to believe in the swing. Latch radius is not a
meter beside the game; it *is* the trajectory. But the rule cuts both ways —
**any mechanic proposed here that does not change where the player physically
ends up will be invisible in exactly the same way.**

### A2. Raising what a reward PAYS cannot separate a masher from a player

Both parties collect rewards, so any across-the-board increase in what a reward
is worth moves the two scores *toward* each other. Measured twice, in two
different forms, and it failed both times — including the version gated on an
earned multiplier, which turned out not to discriminate at the moment of pickup
because even good players are frequently at the base multiplier when they collect.

> **Price risk in what a reward COSTS TO TAKE, not in what it pays.**

Graze radius and latch radius are both costs. Resist "deep grazes pay double".

### A3. Greed with no downside is not a decision

Reaching for an optional reward was well paid — a bot that never reached missed
more than half of what it was offered — and it *still* was not a decision,
because over-committing carried **no penalty at any reaction speed** and the
score curve flattened past a modest commitment level.

> The one decision the game owned happened rarely, and when it happened there was
> no wrong answer to it.

A reward with a price but no downside is a tax you always choose to pay. **The
fix is a wrong answer, not a higher price.**

**This is the defect this project exists to fix, so it is the defect to measure
first.** Sweep score against latch radius. If the curve plateaus, greed has
saturated again and the premise has not delivered. That is a kill-gate question,
not a tuning question — see `MILESTONES.md`.

---

## B. Structural findings

**A lookup is not a decision.** A *lookup* has one correct answer, visible in
advance, and holding it costs nothing — reading and reacting is real skill, but
there is nothing to weigh. A *tradeoff* is a moment where two things want
opposite actions. Measured, the predecessor's tradeoff share was a low
single-digit percentage and flat at every depth, and that one number explained a
stack of unrelated-looking complaints: *"I'm not interacting much"*, *"I'm
waiting on the next obstacle"*, *"I want to view, assess, and act"*.

**Adding content usually moves that share the wrong way**, because most content
is more obstacles and an obstacle is a lookup. The most substantial difficulty
work available there moved it *down*.

**Exclusivity works.** Two goods presented together where taking one forecloses
the other is a tradeoff by construction. It was the only one of four candidate
directions to survive its gates, and it moved the anti-spam ratio the right way —
honest play up, exploit down.

**But a proven shape cannot be scaled by authoring more of it.** Adding more
instances to a large pool did not change how often one was selected; the share
moved by zero. **Raising a share requires changing the selector or the shape,
never adding entries to a pool.**

**Anything symmetric in the player's own state is invisible to an input exploit.**
If alternating between states maps the arrangement onto its own mirror, the
forces average to nothing *and the scale factor cancels out of that average* — so
making the effect stronger changes nothing. That one argument killed five
separate proposed fixes there.

**Check which population your fix punishes.** One rate-based fix left the naive
player untouched and penalised the *correct* expert on most of their frames,
because correct play in that situation looked exactly like spam to the signal
being measured. A discriminator can be sound for scoring and unsound for survival.

**The dead air between two hazards is not spare room** — it is inside both of
their approaches. Anything exerting influence placed there interferes with both.
An anchor exerts influence too, so design the *approach* to an anchor as part of
the anchor.

**Forgiveness compresses the skill curve by construction**, because it is worth
more to whoever fails more. If you add a save, decide in advance what it may cost
the expert-to-novice spread, and measure the spread rather than the novice number.

**Difficulty built on speed runs out of road.** Past some pace a crossing stops
being solvable at all. Escalate on content and placement, which scale without
bound.

---

## C. Presentation

- **Sentences during play are never read.** Reading and playing cannot happen at
  once. Use a single word carried by a distinct shape.
- **A frozen panel at the decision point is worse than nothing** — a player about
  to act dismisses it reflexively, so it interrupts without informing.
- **Put the cue next to the thing the player is watching.** A prompt at the bottom
  edge went unnoticed; making it headline-sized did not help; moving it just under
  the avatar did. The problem was never the size.
- **A prompt that contradicts the goal above it is indistinguishable from no
  prompt at all.**
- **Never let an overlay cover the avatar**, and test that at more than one
  viewport height. Three of four defects real players found were invisible at the
  one height every automated check happened to use.
- **Derive teaching diagrams from the objects they describe.** Hand-authored ones
  drift until the picture contradicts its own caption.
- **Draw what a thing does, not what it is.** An inert pickup drawn as a solid
  shape read as something to bounce off — and then players passed through it.
- **A symmetric outline in a flat colour describes two motions equally, and the
  eye takes the simpler one.** The more physically literal shading was the useless
  one, because it put the cue on the frames with the least surface to carry it.
- **Encode anything critical three independent ways** — glyph, shape, brightness —
  and reserve one channel for the safety-critical distinction so it is not also
  spent on identity. Greyscale is the honest test.

---

## D. Process

- **Assert the property, never the spelling.** Four times in one session a check
  was green while the thing it guarded was broken, and twice the check would have
  blocked the fix. One classified content without reading the data it was
  classifying, so the only way to silence it was to introduce the bug it existed
  to prevent.
- **Control-test every new check** — confirm it fails when the behaviour is
  removed. One was written in a way that could not report a failure at all, and
  nobody noticed because both branches passed.
- **A tool nobody can re-run is a tool nobody checks.** Two audits reachable only
  by knowing the filename led to one of their results being quoted as its own
  opposite for a week.
- **A play report is primary evidence — then measure the CAUSE.** *"Slow and
  easy… waiting on the next obstacle"* was not a difficulty problem; measured, the
  deep game was *poorer*, not harder.
- **Aim work at where players are.** Three of the last four features shipped past
  the depth three of four player tiers ever reached, because every play report
  came from the best player alive. Their reports are excellent evidence about deep
  play and near-zero evidence about the first thirty seconds.
- **Cap the documentation.** Roughly seven thousand lines of design docs against
  fifteen thousand lines of source, plus a handoff and a readme both too large to
  read. Keep the practice; cap the volume.
- **Verification has to be COLLECTED, but it does not have to be collected on a
  billed runner.** The predecessor's CI is `workflow_dispatch`-only and that
  reads like a gap until you see the pre-push hook, which runs the whole suite
  locally before anything reaches GitHub. That is the right shape: the gate is
  free and unavoidable, and CI is a manual backstop for what a local run cannot
  cover. Actions minutes are billed on private repositories, and per JOB rounded
  up -- so a four-job matrix costs more than one sequential job doing the same
  work.
- **Changelog content policy:** only what the player controls. Nothing about what
  the track will do — spawn rules, ramps and thresholds are knowledge the game
  asks players to earn. The test is not "is it interesting" but **who acts on it**.

---

## E. The one thing it never tested

> **Is it fun?** Listed in its own brief as *"unanswerable from here."*

It is not unanswerable. It is answerable by putting the game in front of a
thousand strangers and reading the retention curve — and that is the one
experiment two years of otherwise exemplary measurement never ran.

This project's schedule is built around running it early and cheaply. See
`MILESTONES.md`.
