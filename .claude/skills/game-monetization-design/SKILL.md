---
name: game-monetization-design
description: Designs how a game makes money — ad formats and placement, in-app purchases, hybrid models, pricing, and the ethical and regulatory limits on all of it — with 2026 eCPM and ARPDAU benchmarks to size the outcome. Use this whenever revenue, ads, in-app purchases, pricing, a battle pass, a subscription or "how would this make money" comes up; when choosing where to place a rewarded ad; when modelling whether a game can pay for its own user acquisition; and whenever monetisation might touch children or randomised rewards. Also use before building any economy that money can enter, because retrofitting monetisation into a finished economy rarely works.
---

# Designing monetisation

Three things decide whether a free-to-play game earns: **how many people stay**
(`game-onboarding-funnel`), **what an engaged day is worth**, and **what a player
costs to acquire** (`game-growth-listing`). This skill is the middle term, and it
is worthless without the other two.

**Do not design monetisation before the loop retains.** Revenue per daily active
user is a multiplier on daily active users. Multiplying a number that decays to
zero produces zero.

---

## The models

| model | fits | watch out for |
|---|---|---|
| **Rewarded ads** | session-based casual, run-based arcade | needs a natural moment the player *wants* something |
| **Interstitials** | anything with clean breaks | placement resentment; hard caps needed |
| **Banners** | low-attention, long-session | very low value; costs screen space that has better uses |
| **IAP — consumables** | economies with sinks | requires a designed sink; see `game-economy-balance` |
| **IAP — permanent (remove ads, unlock)** | premium-feeling casual | one-time; predictable and small |
| **Battle pass / season** | live-service with content cadence | a content treadmill you must then sustain |
| **Subscription** | daily-habit games | high retention prerequisite |
| **Premium (paid up front)** | distinctive, reviewable, marketable | mobile conversion is brutal; usually not the answer |

**Hybrid is the current default and it wins on the data.** Top-grossing casual
studios run rewarded video alongside IAP without cannibalising either. Players who
engage with rewarded ads are around **4× more likely to make a purchase**, and
one dataset reports in-game spending rising ~326% after rewarded engagement.

## Benchmarks (as of 2026 — re-check before relying on them)

**eCPM by format, tier-1 markets:**

| format | eCPM | completion / fill |
|---|---|---|
| **Rewarded video** | **$15–$40** (commonly $15–$25) | completion >95%; fill near 98% |
| Interstitial | $5–$15 | forced-exposure completion 60–70% |
| Banner | under $2 | — |

Rewarded video runs roughly **3× interstitial eCPM** with **4–5×** the
view-through rate, and adding it typically lifts **ARPDAU by 30–66%**.

**ARPDAU targets by genre:**

| genre | ARPDAU |
|---|---|
| Hypercasual | $0.03–$0.08 |
| Ads-only casual | $0.01–$0.05 |
| **Hybrid-casual** | **$0.15–$0.50** |

Lifetime ARPU for hypercasual averages around **$0.86** — the lowest of any
tracked genre — against ~$2.99 for match and ~$4.90 for party games. **That number
is the whole business case for a hypercasual title**: it must be acquired
cheaply or organically, because it cannot outbid anything.

## Designing a rewarded placement

A rewarded ad works when the player already wants something specific and the
offer arrives at the moment they want it. Ranked by how well they usually work in
a run-based game:

1. **Continue / revive** at the moment of failure — highest intent, but check it
   against your skill-curve gate first: forgiveness compresses the distance
   between careless and careful play *by construction*, because it is worth more
   to whoever fails more.
2. **Double the run's reward**, offered after the results are shown.
3. **A daily gift multiplier**, once per day, on open.
4. **Unlock a cosmetic or a palette** for one session.
5. **Skip a wait** — only if a wait exists for a good reason.

Rules:

- **Never interrupt a run.** The ad goes at a boundary the player already reached.
- **Always optional, always labelled, always with the reward stated before the
  ad plays.**
- **Cap frequency** and cap it per session, not only per hour.
- **Never make the un-monetised path feel broken.** A game that is unpleasant
  without ads is a game with a bad review score.

## Modelling whether it works

```
LTV(D90)  ≈  ARPDAU × (sum of retention curve to D90)
Viable    ⟺  LTV(D90) > CPI, with payback inside 90–180 days
```

Run this early with **your own retention numbers and benchmark ARPDAU**. For most
small casual titles the answer is that paid acquisition does not clear, and the
route to a business is organic: portals, ASO, and sharing. Knowing that in week
two rather than after a marketing spend is the point of the exercise.

For a web-distributed game the arithmetic is different and often better: portal
revenue share runs **50–80%**, a well-performing casual title on a major portal
typically clears **$200–$2,000/month**, and the top of the catalogue reaches
around **€1M/year**. See `game-growth-listing`.

## Ethical and regulatory limits — read `game-legal-compliance` alongside this

These are not optional and several changed recently.

- **Randomised paid rewards (loot boxes, gacha) are regulated**, increasingly
  strictly. As of 2026 expect: prominent disclosure of their presence in store
  listings *and in advertising*, parental controls preventing under-18s acquiring
  them without consent, and **age assurance that does not rely on
  self-declaration**. Some jurisdictions go further.
- **Saved payment credentials are not evidence of parental consent.** Major
  settlements involving the platform holders have established this.
- **COPPA amendments take effect 22 April 2026**; verifiable parental consent is
  required before collecting personal information from under-13s, and ad
  personalisation for children is heavily constrained.
- **If the game is plausibly played by children, personalised advertising is off
  the table** and contextual ads are the fallback — which changes the eCPM
  assumptions above materially. Model it.

**The design line worth holding.** Near-miss framing, streaks and variable
rewards are powerful because they use the same machinery gambling products use.
Framing a *real* near miss — the player genuinely came close — is fair feedback.
Manufacturing a fake one, engineering a loss to look like a near win, or pricing
relief from artificial frustration is not, and it is the specific practice
regulators are converging on. Keep the distinction explicit in the design doc so
it survives a later push for revenue.

---

## Output format

```
## Monetisation design — <game>

**Prerequisite check:** D1 <n>% / D7 <n>%  — is the loop retaining? yes/no
  (if no: stop, and say so)

**Model:** <chosen> — because <reason>
**Placements:**
| placement | trigger moment | reward | cap | interrupts play? |

**Projection:**
ARPDAU target <$>  ·  retention curve <source>  ·  LTV(D90) <$>
CPI or acquisition route <$ or "organic/portal">  ·  payback <days>
Verdict: viable / not viable / viable only organically

**Compliance:** randomised rewards yes/no · child audience yes/no ·
personalised ads permitted yes/no · age assurance required yes/no
**Design lines held:** <the practices explicitly ruled out>
```

## Common failure modes

- **Monetising before retaining.** Multiplying zero.
- **Assuming tier-1 eCPM** for an audience that is not in tier-1 markets.
- **Ads that interrupt the core loop**, which trade a small revenue gain for a
  retention loss that costs more.
- **A rewarded revive that quietly flattens the skill curve.** Measure the spread,
  not just the revenue.
- **Designing the economy and the monetisation as one curve**, after which no
  balance change is possible without a revenue change.
- **Ignoring the children question until launch**, at which point personalised ad
  revenue disappears from the model and the model was the plan.
