---
name: game-localization
description: Prepares a game for other languages and markets — string externalisation, pseudo-localisation, text expansion, RTL layout, locale-aware formatting, culturalisation and localisation QA. Use this whenever writing player-facing text, building UI that contains copy, planning international release, choosing which markets to enter, or when text is truncated, overlapping or hardcoded. Also use before a store listing goes live, because listing localisation is cheap and pays before full game localisation does.
---

# Localisation, and the internationalisation that has to come first

The distinction that saves the most money: **internationalisation (i18n) is
engineering you do once, localisation (l10n) is content you buy per language.**
Getting i18n right early makes every later language cheap. Getting it wrong makes
the first language expensive and the tenth impossible.

**Sequence it correctly:** localise the **store listing** first — it is cheap and
moves conversion in every market — and localise the **game** only once the
listing proves demand exists. See `game-growth-listing`.

---

## Internationalisation: the engineering

**Externalise every player-facing string.** No exceptions, including error
messages, single words, and the ones you are sure will never change. A hardcoded
string is not a translation problem, it is a code change per language.

**UTF-8 everywhere**, end to end — source, storage, transport, rendering.

**Never concatenate sentences from fragments.** `"You scored " + n + " points"`
breaks in every language with different word order or grammatical agreement. Use
whole strings with named placeholders: `"You scored {score} points"`.

**Handle plurals with a plural-rules library**, not `if (n === 1)`. Languages have
between one and six plural forms; English's two are not the general case.

**Locale-aware formatting** for numbers, dates, times and currency. A bare date
stamped in one timezone announces the wrong day to a reader west of it — one
project hit exactly this and fixed it by rendering a full instant with an explicit
`UTC` label, one shared reference for everyone.

**Never bake text into images or sprites.** It is the most expensive localisation
mistake because it turns a translation into an art task per language. For simple
glyphs, consider drawing from line segments rather than typesetting — it removes
the font dependency, the fallback risk and the locale risk together.

**Fonts must cover your target scripts**, and the licence must permit embedding
(see `game-legal-compliance`). Check CJK, Cyrillic and Arabic coverage explicitly;
fallback rendering is where "it worked in dev" turns into tofu boxes.

## Pseudo-localisation: run it from day one

Pseudo-localisation deliberately distorts source strings — expanding length,
adding accents and brackets — so structural failures surface before any translator
is involved.

> **68% of software teams never run automated pseudo-localisation**, and that is
> associated with a **40% increase in post-launch UI regression bugs in non-English
> markets.**

Make it a build mode and a screenshot pass in CI. It catches hardcoded strings
(they stay undistorted — which is the cheapest hardcoded-string detector there
is), truncation, overlap and clipping, all before spending anything on
translation.

## Text expansion

**Design UI with at least 30–40% extra room.** German and Russian commonly run
**30–35% longer than English**; short UI labels can expand far more in
proportional terms — a three-letter English word can triple.

- **Never size a container to its English content.**
- **Test at the largest text-size setting and the smallest viewport
  simultaneously** — that combination is where layouts fail.
- **Allow wrapping** rather than truncating, and check that wrapped text does not
  push a control off-screen.
- Some languages also run *shorter* (CJK), which can leave a layout looking empty
  — check both directions.

## RTL

If Arabic or Hebrew are in scope, plan for right-to-left properly:

- Mirror layout direction, not just text alignment: navigation, progress
  direction, icons that imply direction (arrows, back buttons).
- **Do not mirror things with real-world orientation** — clocks, some logos, and
  anything representing physical handedness.
- Numbers and embedded Latin text stay LTR inside RTL text; use the platform's
  bidi handling rather than reordering by hand.
- A game whose play direction is meaningful (left-to-right movement) usually
  should *not* mirror the play field. Mirror the chrome; leave the game.

## Culturalisation

Beyond language — the part that causes incidents rather than bugs.

- **Symbols, gestures, colours and religious references** carry different meanings
  by market. Colour associations in particular are not universal.
- **Content rating and legal constraints differ by market** — some markets
  restrict specific imagery, some require disclosure of randomised rewards
  (`game-legal-compliance`), some restrict play time for minors.
- **Names, flags, maps and territorial depictions** are a recurring source of
  serious problems. Avoid maps and flags unless they are essential.
- **Reading level matters more in translation.** A rule of thumb that works well:
  write so a ten-year-old can read the original, and check with a word-length
  audit. Simple source text translates more cheaply and more accurately.

## Localisation QA

LQA has three parts and they need different people:

1. **Functional** — does the build work in this locale? Truncation, clipping,
   font fallback, input methods, sorting, date parsing.
2. **Linguistic** — is the translation accurate and in the right register? Needs a
   native speaker who has seen the game in context. **Translation without context
   is the main cause of bad game localisation** — supply screenshots and a glossary.
3. **Cultural** — is anything inappropriate or confusing in this market?

**Test across device sizes and orientations per locale.** A string that fits on a
6.7-inch phone can break on a 5.4-inch one.

## Pipeline

Set up **continuous localisation**: new strings are exported, translated,
reviewed and reimported automatically. Keep a **glossary** of game-specific terms
and a **do-not-translate list** (proper nouns, the game's name). Without them,
the same object gets three names across a build.

---

## Output format

```
## Localisation readiness

**i18n:**
| item | status |
| strings externalised | |
| UTF-8 end to end | |
| no sentence concatenation | |
| plural rules library | |
| locale-aware number/date/currency | |
| no text baked into images | |
| fonts cover target scripts + licence permits embedding | |

**Pseudo-localisation:** wired into build? <yes/no> — findings: <list>
**Expansion headroom:** <n>% — failures at <viewport × text size>
**RTL:** in scope? <yes/no> — mirroring plan: <chrome / play field>

**Markets:** <list, with rationale>
**Listing localisation:** <done / planned>  **Game localisation:** <done / planned>
**Glossary + do-not-translate list:** <exists / missing>
**LQA plan:** functional / linguistic / cultural — <who, per locale>
```

## Common failure modes

- **Localising the game before the listing**, spending the expensive budget first.
- **Skipping pseudo-localisation**, then finding every layout bug after paying for
  translation.
- **Concatenated sentences**, which cannot be translated well in any language.
- **Text in sprites.** Expensive forever.
- **Translating without context.** The single biggest quality problem in game
  localisation.
- **Sizing containers to English.** Everything else is 30–40% longer.
