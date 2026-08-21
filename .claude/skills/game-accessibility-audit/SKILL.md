---
name: game-accessibility-audit
description: Audits a game or app for accessibility — redundant encoding of critical information, colour-blind safety, contrast measured from rendered pixels, text scaling, motion sensitivity, audio independence, and the WCAG 2.1 AA / EN 301 549 obligations the European Accessibility Act now imposes. Use this whenever choosing colours or a palette, whenever information is conveyed by colour or sound, when adding animation or screen shake, when setting text sizes, when someone asks whether the game is playable by colour-blind or low-vision players, and before any release into the EU. Also use when a contrast or accessibility check needs writing, since most such checks assert the wrong thing.
---

# Accessibility as structure, not as a settings screen

Two separate reasons to do this properly. The first is that a meaningful share of
players cannot use whatever single channel you were relying on. The second is
that since **28 June 2025 the European Accessibility Act applies**, and it is not
optional for anyone selling into the EU.

---

## The legal floor (as of 2026 — see `game-legal-compliance` for the wider picture)

- The **European Accessibility Act** has applied since **28 June 2025**, to small,
  medium and large enterprises, and **to non-EU companies selling to EU
  customers**.
- The presumed-compliance technical standard is **EN 301 549**, which incorporates
  **WCAG 2.1 Level AA**. Native apps are treated as software under it; PWAs and
  web games are web applications and meet WCAG 2.x through it.
- **Games are in scope** where they include text/voice/video chat, **or** are web
  or mobile games that include e-commerce. A game with any purchase flow is in
  scope on that second limb alone.
- Service providers must **keep accessibility documentation** for as long as the
  service is provided. Write it as you go; reconstructing it later is miserable.
- Micro-enterprises providing services have a partial exemption in the services
  half of the Act, but do not plan around it — check current national
  transpositions, which differ, and confirm with a qualified adviser.

This is a summary for engineering planning, not legal advice.

---

## The design rule that matters more than any checklist

**Encode every piece of information the player must act on in at least two, and
ideally three, independent channels.**

A worked example from a game where polarity had to be readable at speed:

1. **A glyph** (`+` / `−`) drawn on every object — drawn from line segments rather
   than typeset, so there is no font to ship, no fallback to go missing and no
   locale to get wrong.
2. **The shape.** *Bars kill, rings score.* The hole in the ring was load-bearing:
   solid shapes scored 72–76% silhouette overlap with the player's own marker,
   and the hole took it to 59% while raising colour distance from under 25 to 49.
3. **The brightness.** Bright means *it is reaching for you* — good on a reward,
   fatal on a hazard.

Three properties of that scheme are generalisable:

- **One channel is reserved for the safety-critical distinction and spends its
  budget there.** Because brightness carried "is this acting on me", it could not
  *also* be used to tell the two polarities apart — which is why the greyscale
  palette deliberately put both poles at near-identical luminance and added
  **hatching** as a fourth channel instead.
- **Shape does the heaviest lifting**, because it survives every colour condition
  and every display setting.
- **The greyscale palette is the honest test.** If the game is playable with hue
  removed entirely, the encoding is structural. Palettes are a backup, not the
  accessibility story.

**Never let colour carry a category it does not mean.** One project's reference
page drew hazards 10-to-1 in one colour with the single reward in the other,
teaching *"red = danger, blue = reward"* — false, and exactly the misreading a
tester arrived with.

## Palettes

Ship at least: a default, a **red–green safe** variant, a **blue–yellow safe**
variant, and a **greyscale** one. Roughly 8% of men and 0.5% of women have some
colour vision deficiency, and deuteranomaly alone is most of it.

Where a convention exists in the world, follow it. Red as positive and blue as
negative is what every physics diagram and every fridge magnet uses; one project
had it inverted and it primed nobody to think correctly.

## Contrast — and how to check it without writing a useless check

Targets: **4.5:1** for body text, **3:1** for large text and for UI components
and graphical objects (WCAG 1.4.11), measured **from rendered pixels**, not from
the stylesheet.

Things that only a pixel-level check catches: a border at 1.43:1 that looked
fine in the hex values; a 14px in-run cue; a primary button visually narrower
than its secondary. All shipped past green suites in one project.

**Write the check against the property, never the spelling.** Two real failures
worth learning from:

- A contrast check pinned itself to a specific drawing call — the *shape* of an
  element rather than its job — so a legitimate simplification turned it red.
- A check modelled a two-tone object as one colour from the palette, so it would
  have reported identical figures however hard the object was shaded. It had to
  be changed to audit each region against the background before it could see
  anything at all.

When an object has a gradient or two tones, decide deliberately whether to
compare pessimistically (worst region) or by mean — a two-stop ramp across 48px
is not separately resolvable at a glance, so the mean is often the honest model,
but say which you chose and why.

## Text

- **Discrete sizes, not a slider.** A slider is fiddly on a phone, unbounded and
  untestable. Four steps driving one variable is enough.
- **Targets scale with text** (see `mobile-ergonomics-review`).
- **The play area does not scale with text**, so the setting never changes
  difficulty.
- **Write so a ten-year-old can read it.** A check that counts long unfamiliar
  words against a short allow-list is cheap and works. One project's controls page
  is 87 words and its settings page 33.

## Motion

- Honour `prefers-reduced-motion` — and honour it *everywhere*, including score
  bumps, screen shake and ambient background motion, not just page transitions.
- Screen shake, flashing and rapid parallax are the common triggers. Nothing
  should flash more than three times per second (WCAG 2.3.1).
- Reduced motion must not remove information. If a shake was the only feedback
  for a hit, reduced motion needs a different cue rather than none.

## Audio independence

**Nothing may be announced by sound alone.** Roughly **60–75% of mobile players
play with sound off** — see `game-audio-haptics` — so this is not only an
accessibility requirement, it is the median case.

Every audio cue needs a visual or haptic partner. And note the gap: `navigator.vibrate`
is unimplemented in Safari on iOS, so a web game has no haptic channel on iPhone
at all and the visual channel must carry it alone.

## Screen readers and semantics

- Every icon `aria-hidden` beside a real written label. An icon-only control is
  unlabelled to a screen reader and ambiguous to everyone else.
- Live regions for status that changes without interaction, at the right
  politeness — `assertive` interrupts, and interrupting during play is hostile.
- Focus order follows visual order; every interactive element has a visible focus
  state.
- Dialogs get `role="dialog"`, `aria-modal`, and focus containment.

---

## Output format

```
## Accessibility audit

**Redundant encoding:** critical information is carried by <channels>.
Failure mode if any one channel is removed: <per channel>

**Palettes shipped:** <list>   Greyscale playable: yes/no
**Contrast, measured from render:**
| element | ratio | required | verdict |

**Text:** <n> discrete sizes; targets scale yes/no; play area excluded yes/no
**Motion:** prefers-reduced-motion honoured in <scope>; flash rate <n>/s
**Audio independence:** <cues without a non-audio partner>
**Semantics:** <labels, focus, live regions>

**EAA / EN 301 549 posture:** in scope because <reason>; documentation kept at <path>
**Findings, ranked by who is excluded:**
```

## Common failure modes

- **Adding a palette and calling it done.** A palette is a backup. If removing
  hue breaks the game, the encoding was never structural.
- **Spending the safety channel on identity.** Once brightness means "dangerous",
  it cannot also mean "type A versus type B".
- **Auditing the stylesheet.** Contrast and effective size are render properties.
- **Checking at one viewport and one text size.** The largest text size at the
  smallest viewport is where layouts fail.
- **Treating accessibility as a late pass.** Every item here is cheap while the
  encoding is being chosen and expensive afterwards.
