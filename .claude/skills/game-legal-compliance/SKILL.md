---
name: game-legal-compliance
description: Maps the legal and regulatory surface of shipping a game — children's privacy (COPPA, GDPR-K), the European Accessibility Act, loot box and randomised-reward rules, age assurance, age ratings, store policies, privacy policies and terms, and third-party IP and licensing. Use this whenever collecting any user data, whenever a game might be played by children, before any store submission or public launch, when adding purchases, randomised rewards, chat, or user-generated content, when writing a privacy policy or terms of service, and when using third-party assets, fonts, code or music. Flag it early rather than late, because most of these constraints change what you build.
---

# The compliance surface

**This is an engineering and planning aid, not legal advice.** It exists so that
compliance shapes the design early — when it is cheap — instead of arriving as a
launch blocker. Anything with real exposure needs a qualified lawyer in the
relevant jurisdictions, and the rules below move faster than most documentation.

Dates and specifics are current as of **2026** and should be re-checked.

---

## The first question: are children in the audience?

Everything downstream depends on this, and the answer is not "we didn't intend
them to be". Regulators look at the game's **subject matter, art style,
advertising, and actual audience**, not at your intent or a checkbox.

**A simple, colourful, one-mechanic mobile game is presumptively child-appealing.**
Plan accordingly.

### If yes (or plausibly yes)

- **COPPA (US).** Verifiable parental consent before collecting personal
  information from under-13s. **Amended rules take effect 22 April 2026.** Note
  that the FTC in a February 2026 policy statement indicated it would not pursue
  operators collecting a child's information *solely* for age verification, given
  appropriate safeguards.
- **GDPR-K (EU).** Stricter processing rules and a higher consent standard for
  children's data. Unlike COPPA's flat 13, member states set the threshold
  **anywhere between 13 and 16**, so the effective age varies by country.
- **Personalised advertising is effectively off the table**, which materially
  changes revenue models. Contextual ads are the fallback — re-run the
  monetisation model with contextual eCPM (`game-monetization-design`).
- **Saved payment credentials are not evidence of parental consent** — settled
  through major platform settlements.
- **Age ratings** via IARC through the store questionnaires; answer them
  accurately, since a wrong answer is itself a violation.

### The cleanest architectural answer

**Collect nothing.** A game that stores no email, no password, no device
identifier, no age and no user-supplied personal data sidesteps most of this
without an age gate. One workable pattern: a **random token minted on first
launch**, with only its SHA-256 stored server-side; the token is the entire
account, and losing it loses the history — which is the honest price of collecting
no recovery identity.

This is a genuine design constraint with genuine costs (no cross-device play, no
account recovery, no deterministic attribution) and it is often worth them. Note
what it does *not* block: local streaks, daily objectives, leaderboards, cohort
retention, and A/B tests (`game-telemetry-plan`).

## Accessibility — now a legal requirement in the EU

- The **European Accessibility Act** has applied since **28 June 2025**, to
  enterprises of all sizes and **to non-EU companies selling into the EU**.
- Presumed compliance is via **EN 301 549**, incorporating **WCAG 2.1 Level AA**.
- **Games are in scope** if they include text/voice/video chat, **or** are web or
  mobile games including e-commerce. Any purchase flow brings you in on the
  second limb.
- **Keep accessibility documentation** for as long as the service is provided.

Treat it as a build requirement, not a legal review item — see
`game-accessibility-audit`.

## Randomised rewards

If the game contains loot boxes, gacha, or any paid randomised outcome, the 2026
environment is substantially stricter than a few years ago. Expect to need:

- **Prominent disclosure of their presence** in store listings *and in any
  advertising* targeting the relevant market.
- **Disclosed odds**, in several jurisdictions and under both major store
  policies.
- **Parental controls** preventing under-18s from acquiring paid randomised
  rewards without consent.
- **Age assurance that does not rely on self-declaration.** Privacy-preserving
  approaches (facial age estimation, ID checks) are emerging, each with real
  accuracy and UX tradeoffs.
- Some jurisdictions treat certain implementations as gambling outright. Belgium
  and the Netherlands are the usual cautionary examples; check current status.

**The cheapest compliance strategy is not to ship paid randomised rewards.** If
the design does not need them, this entire section disappears.

## Data protection generally

- **Privacy policy** — required by both stores regardless of what you collect,
  and it must be accurate. A policy describing data you do not collect is its own
  problem.
- **Lawful basis** under GDPR for every processing purpose; consent where
  required, and consent must be as easy to withdraw as to give.
- **Data subject rights** — access, deletion, portability — need an actual
  process, not an intention.
- **Data residency and transfers** if you have EU users and non-EU infrastructure.
- **Retention limits.** Decide how long you keep what, and delete on schedule.
- **Breach notification** timelines are short (72 hours under GDPR). Know the
  process before you need it.
- **US state privacy laws** (California and a growing list) add their own
  requirements, including for minors.

## Store and platform policies

Read the current versions; they change and they are enforced at review.

- Apple App Review Guidelines and Google Play Developer Program Policies —
  especially the sections on **kids/families, ads, purchases, data safety, and
  account deletion**.
- **Data safety / privacy nutrition labels** must match reality.
- **Account deletion in-app** is required by both if accounts exist.
- Third-party login, ad SDK, and analytics SDK disclosures.
- Web portals have their own content and technical requirements — check per portal.

## IP and licensing

- **Audit every third-party asset**: fonts, music, sound effects, art, code,
  libraries. Keep a manifest with the licence for each and the URL it came from.
- **Fonts are the most commonly-missed licence** in games — desktop licences
  frequently do not cover app embedding. One robust workaround for simple glyphs
  is to draw them from line segments rather than typesetting them, which removes
  the font dependency, the fallback risk and the locale risk at once.
- **Open-source licences** — know which of your dependencies are copyleft and
  what that implies for a distributed binary.
- **Trademark search your title** before you attach it to anything. Renaming after
  launch is expensive; renaming before costs nothing.
- **Do not use AI-generated assets without checking** the provider's terms and the
  current position on ownership in your jurisdiction.
- **Music and SFX libraries** — check whether the licence covers commercial use,
  streaming/video by players, and sub-licensing.

## Terms and consumer law

- **Terms of service / EULA** — especially refunds, account termination, and
  liability.
- **EU consumer law** gives withdrawal rights on digital purchases with specific
  carve-outs; get the flow right.
- **Advertising standards** — a creative must represent actual gameplay. This is
  enforced.

---

## Output format

```
## Compliance review — <game>, <date>

**Child audience:** yes / plausibly / no — because <reasoning, not intent>
**Data collected:** <exhaustive list, or "none">
**Lawful basis / consent model:** <...>

| area | applies? | status | action | owner |
|---|---|---|---|---|
| COPPA (from 22 Apr 2026) | | | | |
| GDPR / GDPR-K | | | | |
| EAA / EN 301 549 | | | | |
| Randomised rewards | | | | |
| Age assurance | | | | |
| Age rating (IARC) | | | | |
| Store policies | | | | |
| Privacy policy / ToS | | | | |
| Third-party IP manifest | | | | |
| Trademark | | | | |

**Blocking for launch:** <list>
**Needs a qualified lawyer:** <list — be honest about which items these are>
```

## Common failure modes

- **"We're not targeting children."** Regulators assess appeal and actual
  audience, not intent.
- **Discovering the children question at launch**, after the revenue model was
  built on personalised ads.
- **A privacy policy that does not match the code.** Both stores check.
- **An unlicensed font.** Ubiquitous, and entirely avoidable.
- **Treating accessibility as optional in the EU.** It has not been since June
  2025.
- **Assuming a jurisdiction does not apply because you are not established
  there.** Most of these attach to *selling into* a market.
