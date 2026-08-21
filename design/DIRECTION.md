# The direction, and the constraint that was hiding

Decided August 2026, after `COMPETITION.md` established the concept was
saturated and `NAMING.md` established that even the wordplay was taken.

**The goal is reach** — lots of people playing it. That is now written down,
because it decides arguments that are otherwise unresolvable.

---

## The constraint nobody had written down

`GUARDRAILS.md` fixes one button, portrait, accessibility, privacy, latency and
fairness. **It never once fixed "real-time."**

That is why nobody questioned it. Across two projects and three mechanics, every
idea was searched inside *twitch arcade* — and twitch arcade is precisely the
space `COMPETITION.md` proved is mined out. The constraint doing the most damage
was never on the list, so it was never argued with.

## What was dropped, and what each one bought

| dropped | what it buys |
| --- | --- |
| **Real-time** | Reopens mechanical novelty — comprehension load was only ever fatal *under time pressure*. Removes the reaction-time floor entirely, so children and players over 60 compete on equal terms. Makes the daily verified format natural rather than bolted on. |
| **Endless scoring** | Runs become bounded, and **a bounded run is the only kind that produces a shareable result.** Wordle's grid needed a finite puzzle; a score counter cannot make one. |
| **Single-player** | Async ghost duels on the daily course. The privacy stance survives untouched — a ghost is a replay, not an account. |

## What was explicitly kept

- **All ages, instantly readable.** The reason for existing. Dropping real-time
  makes this easier, not harder.
- **Portrait, one thumb, whole screen.** This is the distribution channel.
- **One self-contained offline HTML file.** Exactly what the web portals want.
- **Privacy by construction.** Free, differentiating, and it dodges COPPA/GDPR-K.
- **Determinism and replay verification.** The moat. Everything else is
  negotiable; this is not.

---

## The technical finding that made this cheap

**The simulation does not have to change.**

`Replay.events` is already *"a strictly ascending flat array of integers"* —
even indices press, odd indices release — and `runReplay` re-runs it with no
notion of how fast those frames were chosen. **The sim cannot tell a reflex from
a deliberation.** A frame picked in 80 milliseconds and a frame picked after
thirty seconds of thought produce byte-identical runs.

So the whole pivot lives in the *client*: instead of reading live pointer events,
it presents each decision untimed and emits the same integer array. The physics,
the replay format, the verification, the golden hash and the determinism gate are
all untouched.

The one real sim change is a **course end** — a finish, so a run is bounded.
That needs a `CONFIG_VERSION` bump and little else.

## The finding this promotes

`REJECTED.md` records the release-angle tradeoff as the most important thing
learned so far: exit velocity splits one speed between height and lateral travel,
you need both, and it cannot saturate.

**Under a clock that decision happens in about eight milliseconds and the player
never sees it.** `COMPETITION.md` calls it "invisible in a store listing" and it
was invisible in the game too.

Untimed, with the resulting trajectory drawn as you choose it, **that tradeoff
becomes the entire game.** This is not a retreat from M0. It is the promotion of
the one thing M0 found.

---

## What the screen found, honestly

Checked before committing, because the last pivot was recommended without
checking and `COMPETITION.md` records what that cost.

**The daily-physics-puzzle space is not empty.** *Kinda Hard Golf* is a daily
physics golf puzzle — HTML5, mobile web, one shot a day, Wordle-style spoiler-free
share. *GuessTheBounce* is a daily physics puzzle with four attempts. Daily
solitaire, FreeCell and Queens all run date-seeded shared deals with boards.

**But this is a different kind of occupied.** Stickman Hook is 200M downloads and
a decade of clones — mined out. This is a handful of recent small web games in a
format that is visibly still forming. Early enough to matter, proven enough not
to be a fantasy.

**And not one of them verifies anything.** Every daily leaderboard in that set is
self-reported. That gap is what the architecture here already fills, and it
remains the only unclaimed position found in six rounds of searching.

**Do not treat this as settled.** Re-screen before the first public daily, and
add anything found to `COMPETITION.md`.

---

## What is now fixed, and what is still open

**Fixed.** The goal is reach. Runs are bounded. Decisions are untimed. The daily
course is shared and the board is replay-verified. Ghosts are how it spreads.

**Open, and deliberately so.**

- The exact input grammar. The proposed model is in `BRIEF.md` and it is a
  proposal, not a measurement — it needs a prototype in front of a person.
- Whether the scoring is distance-on-a-budget or something else.
- Whether ghosts are opt-in, and how a stranger's ghost is chosen.
- The name. Per `GUARDRAILS.md` §2 it is free until the first public daily.
