---
name: game-growth-listing
description: Plans how a game finds players — store listing and ASO, creative and playable ad testing, CPI benchmarks, web-portal distribution, and share/virality mechanics. Use this whenever discussing marketing, launch, distribution, discoverability, app store listings, screenshots, icons, keywords, ad creatives, or "how do we get players"; when choosing between app stores and web portals; and when a finished game has no audience. Also use when designing a share feature or a daily challenge, since those are distribution, not features.
---

# Getting the game in front of people

A finished game with no distribution plan is the most common way small studios
fail, and it is entirely avoidable. Decide the channel **before** the game is
finished, because the channel changes what you build.

---

## Pick the channel first

| channel | reach | cost to enter | revenue share | fits |
|---|---|---|---|---|
| **Web portals** (Poki, CrazyGames, and similar) | Poki ~**100M MAU**, ~122M visits/mo; CrazyGames ~61M visits/mo | very low — a single HTML file | **50–80%** to the developer | one-file HTML5 games, instant play, no install |
| **App stores** | vast, but discovery is paid | store fees, review, compliance | 70–85% after fees | anything needing an install base or IAP |
| **Publisher deal** | their UA budget | a slice of everything, and control | negotiated | when you cannot fund UA |
| **Organic / social** | unbounded, unreliable | time | all of it | genuinely shareable results |

**For a small one-mechanic game, the web portals are usually the right first
channel** and are routinely overlooked. The HTML5 market passed **$6bn** by 2026
and releases nearly tripled year over year, so it is competitive — but a portal
gives you what you cannot otherwise buy: **a statistically meaningful retention
curve on strangers, in days, at no acquisition cost.** Typical earnings are
modest ($200–$2,000/month for a well-performing casual title) with the top of a
major catalogue around €1M/year; treat the money as secondary to the data at
first.

Multi-portal bridges let one build publish to several portals at once. Non-exclusive
licensing deals also exist (roughly $300–$800; $5,000+ for exclusive).

**Build implication:** keep the game shippable as **one self-contained offline
HTML file with no external references**. It is the portal-native format, it is
what you hand a playtester, and it costs nothing to maintain if you never let it
break.

## CPI reality check (as of 2026)

| segment | iOS | Android |
|---|---|---|
| Blended mobile game | **$4.22** | **$2.97** |
| Casual | ~$2.50 | ~$1.50 |
| RPG / hardcore | ~$6.00 | ~$4.50 |

Global gaming CPI is up roughly 30% year over year — North America ~31%, Europe
~47%. **Set this against your modelled LTV** (`game-monetization-design`). For most
small casual titles paid acquisition does not clear, and that is a finding, not a
failure — it just means the plan is organic and the game must be built for
sharing rather than for buying.

## Store listing / ASO

ASO and paid acquisition compound; organic uplift from paid investment is growing
rather than shrinking, so they are not alternatives.

**Ranked by impact on conversion:**

1. **Icon.** The single highest-leverage asset. Test it in a grid of competitors
   at real size, not in isolation at 512px. It must read at 48px.
2. **First two screenshots.** Most viewers never scroll. Show the *verb* of the
   game — what the player does — not a menu and not a logo.
3. **Title and subtitle.** The highest-weight keyword fields. One concrete noun
   about the mechanic beats a clever name with no search volume.
4. **Video / preview.** Show gameplay within two seconds. No logo intro.
5. **Keyword field / long description.** Real search terms, not aspirations.
6. **Ratings and reviews.** Prompt at a moment of success, never after a failure,
   and never during a run.

**Localise the listing before localising the game.** Listing localisation is
cheap and moves conversion in every market; full game localisation is expensive
and only pays once the listing proves demand. See `game-localization`.

## Creative testing

- **Video is still ~81% of gaming creatives**, but **playables carry the highest
  performance scores** and are the fastest-growing format — and **only about 7% of
  mobile game advertisers use them at all**. For a one-mechanic game whose whole
  pitch is "you'll understand it in three seconds", a playable is close to an
  unfair advantage.
- **85%** of high-performing playables include a tutorial prompt and **92.5%**
  embed a lead-in video. Hybrid video-into-playable is the growth format.
- **Test one variable at a time**, with enough impressions for the difference to
  be real. Hook (first 2 seconds), core demo, and call to action are separate
  experiments.
- **Cadence must match genre economics.** A single testing rhythm across genres
  fails, because the CPI spread between them is enormous.
- **Never show gameplay the game does not have.** Beyond the ethics, it inverts
  retention: you acquire people who wanted something else.

## Sharing and virality — design it, do not hope for it

For a run-based game the strongest share artifact is **a shared daily seed**: one
track, everyone, comparable by construction. It gives people something to compare
rather than something to boast about, which is what actually spreads.

- **A share card with the score, the date, the seed and a link.** Rendered as an
  image, because platforms surface images.
- **A web app manifest and an install prompt.** A game that cannot go to a home
  screen has no second session by default.
- **Name the target.** "3 short of your best" and "beat 214" are shareable; a bare
  number is not.
- **Never gate content behind sharing.** It converts poorly and reads as hostile.

## Launch sequencing

1. **Soft launch to a portal or a small market.** Get D1/D7 on strangers.
2. **Fix the funnel** against real numbers (`game-onboarding-funnel`).
3. **Only then** consider paid acquisition, and only if LTV clears CPI.
4. **Store launch** with the listing already tested.
5. **Sustain**: a content or event cadence you can actually keep. A cadence
   announced and then missed costs more than one never promised.

---

## Output format

```
## Growth plan — <game>

**Primary channel:** <choice> — because <reason>
**Build implication:** <what this requires of the product>

**Economics:**
CPI benchmark <$> · modelled LTV(D90) <$> · verdict: paid viable / organic only

**Listing:**
| asset | current | issue | priority |

**Creative plan:** <formats, variables under test, cadence>
**Share mechanics:** <what exists, what is missing>
**Sequence:** <soft launch → fix → scale, with the gate at each step>
```

## Common failure modes

- **Building the whole game before thinking about distribution**, then discovering
  the channel wanted a different build.
- **Treating the store listing as paperwork.** It is the conversion step in front
  of everything you built.
- **Scaling paid acquisition before the funnel is fixed** — buying users into a
  leaking bucket, at $2–4 each.
- **A share button with nothing worth sharing.** The artifact has to be
  comparable, not just personal.
- **Ignoring portals because they feel small.** They are the cheapest source of
  honest retention data that exists.
