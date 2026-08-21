---
name: game-design-review
description: Reviews a proposed or existing game mechanic for whether it actually creates a decision, using the lookup-versus-tradeoff test, the movement test, and the saturation test. Use this whenever someone proposes a new mechanic, power-up, meter, currency, modifier or "make it more engaging" change to a game; whenever a playtest report says the game is boring, repetitive, slow, or "I'm just waiting"; whenever difficulty is being tuned to fix an engagement complaint; and before writing any code for a new gameplay system. Also use it when reviewing an existing mechanic that players say they do not understand or cannot feel.
---

# Reviewing a game mechanic

Most proposed mechanics fail for one of three reasons, and all three are
detectable before anything is built. This skill is a screen, not a substitute
for playing — but it kills the ideas that were never going to work, which is
where most design time is lost.

The three tests below came out of a project that built, measured and threw away
three scoring mechanics in a row before working out that they had all failed for
the same reason. Applying the tests takes twenty minutes. Rediscovering them
takes months.

---

## Test 1 — Is this a decision, or a lookup?

Classify the moment-to-moment demand the game makes:

- A **lookup** has one correct answer, visible in advance, and holding it costs
  nothing. Reading and reacting is real skill. It is *not* a decision, because
  there is nothing to weigh.
- A **tradeoff** is a moment where two things want opposite actions, so taking
  one means giving up the other.

An arcade game will be mostly lookups and that is fine. What matters is the
**share**, and whether anyone has measured it. In one measured case the share
was **a low single-digit percentage — one real decision every twenty-odd seconds
against a lookup roughly every second** — and that single number explained a stack
of unrelated-looking complaints: "I'm not interacting much", "I'm waiting on the
next obstacle", "I want to view, assess, and act".

**What to do with a proposal:** ask what fraction of the moments it changes are
lookups today, and whether it converts any of them into tradeoffs. If it does
not, it is decoration on a lookup, and it will feel like decoration.

**The trap worth naming:** adding more content usually moves this share the
*wrong* way. In one project the most substantial difficulty work available
moved the tradeoff share *down* — because what it added was more obstacles, and
an obstacle is a lookup.

## Test 2 — Does it change how the avatar MOVES?

Three mechanics in the reference project were built, shipped behind a menu
button and played by real testers. The verdicts:

> *"I can't really tell what it's doing, so I don't think it's effective."*
> *"The bar barely goes down… I don't really understand the use of it."*
> *"The pull isn't that intuitive… doesn't make the game any more fun."*

One paid in points after a pickup. One paid in permission that was almost never
withheld. One changed how far you could reach for something optional. **Not one
of them changed how the avatar moved.**

> In a game whose vocabulary is one object moving, a mechanic that does not
> change the movement is invisible — however carefully it is drawn.

**Apply it like this:** if the mechanic were switched on and off silently, would
a player notice from the motion alone? If the answer is "they'd see the meter
change", that is a no.

This is the single highest-yield question in the skill. A meter beside the game
is not a mechanic.

## Test 3 — Does greed saturate?

For any mechanic offering an optional reward, sweep the commitment level: how
does score respond as a player reaches harder for it?

The failure signature is a **plateau**. In one project, reaching was worth well
over twice what never reaching was worth, and a bot that never reached missed
over half of what it was offered — so the reward was priced — but over-committing
carried a **0% penalty at every reaction tier tested**, and the curve flattened
past a modest budget.

> The one decision the game owned happened rarely, and when it happened there
> was no wrong answer to it.

A reward with a price but no downside is not a decision, it is a tax you always
choose to pay. **The fix is a wrong answer, not a higher price.** Two shapes
that work:

- **Exclusivity.** Two goods presented together where taking one forecloses the
  other. This is a tradeoff by construction. In the reference project it was the
  only one of four candidate directions to survive its gates.
- **Stake.** Reaching risks something the player already has and already
  understands losing.

---

## Two rules that kill whole categories of proposal

**Changing what a reward PAYS cannot separate a skilled player from an
exploiter**, because both parties collect rewards. Any across-the-board increase
moves the two scores toward each other. Measured: a depth-scaled payout moved the
exploit ratio the wrong way, through a bar it had been comfortably under. **Price risk
in what a reward COSTS TO TAKE, not in what it pays.**

**Anything symmetric in the player's own state is invisible to an input
exploit.** If a player alternating between states maps the arrangement onto its
own mirror, the forces average to nothing *and the scale factor cancels out of
that average* — so making the effect stronger changes nothing. In the reference
project this one argument killed five separate proposed fixes. Before proposing
an anti-exploit mechanism, check whether the exploit survives by cancellation;
if it does, magnitude is not the lever.

And the corollary that matters more: **check which population your fix actually
punishes.** One tap-rate-based fix left the naive player untouched at 0% of
frames while penalising the *correct* expert player on 61.6% of theirs, because
correct play in that situation looked exactly like spam to the signal being
measured. A discriminator can be sound for scoring and unsound for survival.

---

## How to run a review

1. **Read the project's rejected-ideas log first**, if one exists. Most obvious
   proposals have already been measured somewhere. If the proposal is in there,
   say which measurement is believed wrong or what has changed — that is the only
   honest way to reopen one.
2. **State the question the player answers, moment to moment**, in one sentence.
   If you cannot, the mechanic has no defined role.
3. **Run the three tests.** Write the answers down, including the ones that pass.
4. **Name what would have to be true** for the proposal to work, and what
   measurement would show it.
5. **Check where in the game it lives.** A mechanic gated behind a depth most
   players never reach is a mechanic most players never meet — see
   `game-onboarding-funnel`.

## Output format

```
## <mechanic name>

**The question it changes:** <one sentence, or "none">

| test | verdict | reasoning |
|---|---|---|
| Lookup or tradeoff | pass / fail | |
| Changes the movement | pass / fail | |
| Greed saturates | pass / fail / n-a | |

**Prior art:** <what in the rejected log this resembles, and why it is or is not the same>

**Verdict:** BUILD / MEASURE FIRST / DEAD
**If MEASURE FIRST — the gate:** <the number, and the bar, decided now>
**If DEAD — the reason, in one sentence, for the log.**
```

## Common failure modes in reviews

- **Reviewing the implementation instead of the idea.** The question is whether
  the mechanic can work, not whether this version of it is well built.
- **Accepting "it will feel better in motion" without a prediction.** Ask what
  specifically will be different, so the playtest can disagree.
- **Passing something because it is cheap.** Cheap and invisible is still
  invisible, and it costs a version bump and a leaderboard reset in most
  architectures.
- **Letting difficulty answer an engagement complaint.** Speed, density and
  difficulty ceilings change how fast and how often the lookup arrives. They do
  not change what fraction of it is a choice. Research on skill-challenge
  balance is genuinely mixed — one pre-registered study using AI-controlled
  difficulty found no significant effect on enjoyment or engagement at all — so
  treat "make it harder" as a hypothesis needing evidence, not as a default.

## When to write the finding down

Every mechanic killed here should end up in a rejected-ideas log **with the
measurement or the argument that killed it**. A log of failures with numbers
attached is worth more than a backlog of ideas, because it is the only thing
that stops the same proposal arriving every quarter. Start it when it is empty.
