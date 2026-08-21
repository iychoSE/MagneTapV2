# What cannot change

Inherited where the reasoning still holds, changed where the game changed, and
each one carries its reason so it can be argued with.

There are fewer of these than the predecessor has, deliberately. A guardrail
written before anything has shipped is usually a guess wearing a uniform. The
section at the end lists what is explicitly *not* fixed yet.

---

## 1. The simulation is deterministic and a server replays it

The client never sends a score. It sends the frames the player pressed and
released — a few hundred integers — and the server re-runs them through
byte-identical physics to derive the score. Faking a leaderboard entry means
actually playing the run.

That only works if both hosts compute the same bits, so:

- **In `packages/sim`, use `+ − × ÷` and `sqrt` only.** These are the operations
  IEEE-754 requires to be correctly rounded on every platform. `Math.pow`,
  `Math.hypot`, `Math.sin`, `Math.cos` and `Math.atan2` are implementation-defined
  — different engines may return a different last bit, and one bit compounds over
  thousands of frames into a different run. **A unit test greps the sim sources to
  enforce this. Port that test in the same commit as `determinism.ts`.**
- **Trigonometric constants are decimal literals, never computed.** The swing's
  rotation constants are the obvious trap: `Math.cos(TAU/240)` puts a banned
  function into the deterministic path even though it runs only once. Compute
  offline, paste the decimal, comment which angle it is.
- **The simulation is frame-locked at 120 Hz and never sees frame delta.** It
  advances in whole 1/120 steps from an accumulator, so a 60 Hz phone and a
  120 Hz one produce identical runs from identical input.
- **Never use wall-clock time in the sim.** A decay "after ~5 seconds" is 600
  frames.
- **Prefer `a * k <= b * m` over a division when comparing.** Exact products beat
  a ratio that can round differently.
- **Every tie-break must be explicit and ordered.** Anchor selection especially:
  "nearest wins, ties break by ascending index". A tie broken by iteration order
  is a replay divergence that will appear in one run in a thousand.

Rendering is decoupled and may use whatever maths it likes. **That makes every
unit of game feel free** — it invalidates no replay and needs no version bump.

**`CONFIG_VERSION` must be bumped whenever the tuning surface changes**, including
a single authored coordinate. Replays are only comparable within one version.

---

## 2. The one string you cannot change later

The daily seed is a pure function of the UTC date and a namespace string. Change
that string and **every daily track ever produced is regenerated and every daily
leaderboard entry is orphaned.**

**It is now `latchline:v1:`, and that was the last free moment to set it.** The
string changed twice while nothing had shipped — once at the pivot, once when the
game got its real name — which was fine, because no public daily has ever run.

**From the first public daily onward it may never change, including if the game
is renamed again.** If the name changes after that, the namespace keeps saying
`latchline` forever, and that is the correct outcome rather than a wart to tidy.

---

## 3. One button, whole screen, press and release

No swipes, no on-screen buttons, no second input anywhere in a scored run. The
entire screen is the latch surface — which is *why* there is no pause control: a
pause button would sit inside the input surface.

A held input is permitted here where a charge meter would not be, because a
tether is drawn continuously as a line between two objects. The rule that governs
both:

> **Nothing may require the player to remember something the screen is not
> already showing.**

Apply that to any proposed mechanic. A proposal needing a second input is a
proposal for a different game; say so plainly if that is what you mean.

**One scoped exception is permitted:** coaching overlays outside a scored run may
spend a corner of the surface for an exit control, because a tester on a phone
with no way out of a lesson is a worse failure. **A scored run may not.**

---

## 4. The fairness contract

Checked at the hard end of the curve, because a fairness check run at the starting
difficulty is testing a game nobody complains about.

- **Correct input survives.** A player who reads the track and latches
  competently dies 0% of the time.
- **Nothing lethal before the safety floor.** Fix a distance and hold it.
- **Skill pays and the ceiling is earned.** Every tier beats the one below, and
  the expert-to-novice spread has a floor you write down.
- **Reaction matters without being superhuman.** A skilled human should reach a
  large fraction of the physical optimum.
- **Failure is legible.** No single death cause dominates for any tier.

**The survival and scoring guarantees pull against each other and must be
measured together.** Fixing one silently breaks the other.

> **Engagement comes from making SCORING demand risk, never from making SURVIVAL
> harder.**

That rule was arrived at expensively and it is correct. Note the one honest cost:
a contract guaranteeing correct input always survives also **caps peak arousal**.
The adrenaline has to be manufactured in the scoring stake, in near-miss framing,
and in the feel — all available without touching the contract.

---

## 5. Accessibility is structural, not a setting

Do not remove any of these:

1. **Shape carries the meaning.** *Rings are for you, bars are against you.* Only
   a latchable anchor is a ring. Never add an object that is both.
2. **Brightness carries the safety cue** — bright means it is acting on you.
   Because brightness is spent on safety, it must **not** also be spent telling
   two object classes apart.
3. **A greyscale palette is shipped and is the honest test.** If it needs a fourth
   channel — hatching — add one rather than lean on hue.

Also fixed:

- **Discrete text sizes, not a slider.** A slider is fiddly on a phone, unbounded
  and untestable.
- **Touch targets at `min-height: max(46px, 3.2em)`** so they grow with the text
  size. This clears the research floor of ~9.2mm for a sub-4% error rate, and it
  grows for the players who need it most — children miss a 7mm target almost 30%
  of the time, and users over 60 need targets 20–40% larger.
- **The canvas is untouched by the text-size setting, so text size never changes
  difficulty.**
- Every icon `aria-hidden` beside a real written label. Nothing announced by sound
  alone — most mobile players are muted, so this is the median case rather than an
  edge one.
- **Written so a ten-year-old can read it.**

**This is also a legal floor in the EU.** The European Accessibility Act has
applied since 28 June 2025, to companies of every size including non-EU companies
selling into the EU, with EN 301 549 (incorporating WCAG 2.1 AA) as the presumed
compliance standard. A game with any purchase flow is in scope. See
`.claude/skills/game-legal-compliance`.

---

## 6. Portrait, one thumb, one lookahead

**A fixed lookahead on every device.** Screens too short to also leave a margin
behind the player letterbox at the sides rather than lose warning time. **No
warning-time quantity may be a function of the viewport** — the predecessor once
scaled lookahead with width and handed one phone a 78% handicap decided by
hardware.

The whole-screen input surface is an asset worth protecting: about **49% of
people use a phone one-handed, 36% cradled, 15% two-handed, and roughly 75% of
all interactions are thumb-driven.** A whole-screen target is the only control
scheme that costs nothing in any grip, at any hand size, for either hand.

**Non-game chrome must respect the thumb map.** Do not put a control a frustrated
beginner needs in a top corner — the one region a one-handed player cannot reach
without re-gripping.

---

## 7. Input latency

Bind gameplay input to `pointerdown` / `pointerup`, **never to `click`**.

Tap latency is imperceptible below about **24ms**, with a just-noticeable
difference around **69ms**, while commercial touchscreens ship at 50–200ms end to
end. The `pointerdown` binding is worth roughly 50–100ms on its own.

**The visual response to a press must land on the next rendered frame**, not the
next simulation step.

---

## 8. Privacy by construction

No email, no password, no device identifier, no age, no user-supplied personal
data beyond a chosen handle. A player is a random token minted on first launch;
the database stores only its SHA-256.

The game targets all ages, and collecting nothing is the cleanest way to stay
clear of COPPA/GDPR-K without an age gate. Playtest metrics are local-only,
copyable and erasable by the player, with no network call.

**Any design needing accounts, social features or profiles runs straight into
this.** Note what it does *not* block: a local streak, local daily objectives, a
personal-best ladder, leaderboards, cohort retention and A/B tests. The
predecessor left its entire retention layer unbuilt citing this constraint; the
constraint was not the reason.

---

## 9. A new object type costs a lesson

If the generator can produce it, the player must be able to learn it somewhere
other than by dying to it. Keep a check that asserts every producible object type
is taught.

Here that is cheap, because teaching happens inside the first run rather than in a
course. **That is a reason to keep the object count low, not a licence to raise
it.**

---

## 10. Nothing may punish absence, and nothing bought may touch a run

Two rules from the retention review. Both are guardrails rather than preferences,
because both are cheap to violate and expensive to reverse.

**Absence creates content; it never destroys progress.** Every course ever
generated stays playable forever. A player gone a month returns to thirty things
to play, not thirty things they lost. Nothing earned may be removed by time.

That rules out, permanently: **streaks, energy, expiring rewards, expiring
courses, catch-up systems and grace periods.** The last two are not omissions —
catch-up exists to repair damage from missed days, and if nothing is lost there
is nothing to repair. Their absence is the feature.

> **Never build a mechanic whose failure mode is abandonment.** A streak's
> failure mode is not a missed day, it is the player never coming back, because
> the only thing they were protecting is gone. Test every retention idea by
> asking what it does to someone who missed a week.

**Nothing purchasable may affect a verified run.** Not attempts, not position,
not score, not the physics. The board being unfakeable is the only defensible
asset this project has, and its credibility cannot be restored once spent. Sell
expression and additional authored content — never access, advantage or patience.

Both rules have a shared enemy: **optimising for daily active users.** DAU
rewards exactly what is banned above, so it must not be the target. Measure
return-after-a-break instead.

## 11. What is explicitly NOT a guardrail yet

Stated so nobody treats a v1 decision as sacred:

- The object list. Expect it to change.
- Fixed angular speed versus radius-quantised bands. Try fixed first, measure.
- Scoring weights, the chain rule, graze radius — all tuning.
- The absence of a second sim implementation. Add one when there is a leaderboard
  worth defending.
- The game's name, and therefore the seed namespace — until the first public daily.

**And one that turned out never to have been a guardrail at all.** Nothing in
this document ever fixed **real-time play** — yet every design decision for two
projects was made inside it, unexamined, because an unwritten assumption cannot
be argued with. It has since been dropped deliberately; see `DIRECTION.md`.

**The lesson generalises and is worth more than the instance.** This list is not
the set of things that constrain the project. It is the set of constraints
somebody wrote down. When a design space feels empty, look for the constraint
that is doing the most work and is not on any list.
