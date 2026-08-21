---
name: game-economy-balance
description: Designs and stress-tests a game's scoring, reward and risk economy — score formulas, multipliers, combo chains, currency sinks and sources, and the anti-exploit gates that stop a degenerate strategy out-earning skilled play. Use this whenever tuning score or reward values, adding a multiplier or combo system, designing an in-game currency or progression economy, investigating whether spamming or an exploit beats real play, or checking that a skill curve still rewards skill. Also use when a playtester says scoring feels arbitrary, that they don't know why they got points, or that a cheap strategy works better than playing properly.
---

# Balancing a game economy

An economy is balanced when **the best strategy is the one the game is about**.
Everything below is machinery for detecting when that has stopped being true —
usually silently, and usually because a change made for a good reason moved a
ratio nobody was watching.

This works for a score economy (points, multipliers, combos) and a resource
economy (soft/hard currency, sinks and sources) alike. The gates differ; the
method does not.

---

## Start by writing down the gates

Decide these numbers **before** tuning anything, and put them in a check that
runs in CI. An economy tuned until the complaint goes quiet is an economy with
no defined target.

| gate | typical bar | what it protects |
|---|---|---|
| **Anti-exploit ratio** | a degenerate strategy scores **< 0.95×** what skilled play scores | the game being about what it says it is about |
| **Skill spread** | top tier median **≥ 2.5×** bottom tier median | that skill is worth acquiring |
| **Reaction value** | perfect reaction worth **≥ 1.1×** a realistic human (~180–250ms) | that the game is playable by humans |
| **Greed has an interior maximum** | score-vs-commitment curve is **not a plateau** | that "how far do I push" is a real question |
| **Sink/source balance** (resource economies) | currency stock is bounded over a long session | that the economy does not inflate to irrelevance |

Each gate needs a bot or a model to measure it. Write those first — a gate you
cannot re-run is a gate nobody checks.

---

## The four measurements that find real problems

### 1. The exploit sweep

Model the cheapest degenerate strategy you can think of — mashing the input,
holding one state, never engaging with the optional system — and score it
against a model that plays properly. Run both over many seeds.

**Report the ratio, not the scores.** Absolute scores move every time you touch a
constant; the ratio is the thing with meaning.

The finding worth carrying: in one project a mash strategy walked the game's
signature obstacle ~100% of the time, and **five separate physics-side fixes
failed**, because the exploit survived by *cancellation* rather than by
overpowering anything. The only lever that ever bit was a **scoring** one — a
multiplier ceiling tied to input rate, which withheld points without withholding
survival. That distinction is general:

> A rate-based discriminator is usually sound for scoring and unsound for
> survival, because correct play often looks like spam to the signal.

### 2. The commitment sweep

Parameterise "how hard does the player reach for the optional reward" as a
budget from 0 to 1, and plot score against it at several reaction-time tiers.

- **A rising curve that plateaus** means greed is priced but has no downside.
  "How far do I reach" has no wrong answer. This is the most common silent
  failure in an arcade economy.
- **A curve with an interior maximum** means over-committing costs something.
  That is what you want.
- **A flat curve** means the optional system is not worth engaging with at all.

Also record capture rate at budget 0 — what a player who *never* reaches picks up
anyway. If it is high, the rewards are incidentally free and the risk they are
supposed to price is fictional. In one project the large majority of rewards were
free this way until placement was keyed to the local hazard state, which took it
down to a small minority.

### 3. The tier ladder

Model at least four skill tiers with different reaction times and error rates,
and report median run length, score, and cause of failure for each.

**Every tier must beat the one below on score, and the causes of failure should
shift as tiers improve.** If the same failure dominates every tier, the game has
one wall rather than a curve. If a fix improves the bottom tier without moving
the top, check the spread gate — forgiveness compresses the curve *by
construction*, because it is worth more to whoever fails more.

### 4. The depth profile

Run the same measurements banded by progress, not just per run. A project that
measures "how much of a run has nothing to decide" across a whole run and never
across its deep half will not see the complaint its best players are making.
One project's difficulty audit hid a real regression until its ceiling was
widened past the depth complaints came from.

---

## Designing the score formula

**Prefer additive over multiplicative for the top-level terms.** Multiplying
distance by collectibles made a 90-second run worth 10× a 30-second one in one
project, which crushed the value of everything except surviving. Addition keeps
both terms linear and legible.

Record the cost honestly when you change this: in one project greed paid
substantially more under multiplication than under addition. **Linear growth and maximum reward
for greed are in direct tension**, and the collectible's point value is the lever
between them.

**Make each term explainable in one line on the results screen.** If a player
cannot tell which of their actions produced the number, the economy is not
teaching anything, whatever it is rewarding.

**Guard the multiplier with something the player controls and can see.** A
multiplier that silently caps is worse than no cap: in one project the ceiling
was the correct fix and its only real failure was that nothing on screen said
the ceiling had come down.

---

## Resource economies specifically

If the game has currencies rather than only a score:

- **Name every source and every sink.** Draw the graph. A currency with no sink
  inflates; a sink with no source is a wall.
- **Model a long session and a long lifetime**, not one run. Inflation is
  invisible at the timescale you playtest at.
- **Check the conversion path.** If soft currency converts to hard currency in
  any direction, that rate is the whole economy and it needs its own gate.
- **Separate progression pacing from monetisation pacing.** If they are the same
  curve, every balance change is also a revenue change and you can never move
  either. See `game-monetization-design`.

---

## Output format

```
## Economy review — <change or system>

**Gates, measured:**
| gate | bar | before | after | verdict |
|---|---|---|---|---|

**Commitment curve:** <plateau / interior max / flat> at <tiers tested>
**Tier ladder:** <medians per tier, and whether each beats the one below>
**Dominant failure cause per tier:** <table>

**What moved and why:** <one paragraph>
**What this costs:** <the honest tradeoff — every economy change buys one thing with another>
**Recommendation:** SHIP / TUNE / REVERT
```

## Common failure modes

- **Tuning until the check goes quiet.** If a bar is nearly missed and a smaller
  step slips under it, the mechanism has still failed — you have only moved it
  below the threshold. Say so.
- **Measuring the exploit per run instead of per opportunity.** A run-level
  number hides a per-obstacle exploit behind everything else that happened.
- **Changing a constant without re-running the other gates.** They pull against
  each other by construction: survival guarantees and scoring guarantees are in
  tension, and fixing one silently breaks the other. Run them together.
- **Forgetting the config version.** In any architecture where scores are
  verified against a replay, changing a single tuning constant invalidates every
  stored run. Bump the version in the same commit.
- **Reporting scores instead of ratios.** Ratios survive retuning; scores do not.
