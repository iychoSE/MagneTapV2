---
name: mobile-ergonomics-review
description: Reviews a mobile interface for thumb reach, touch target size, input latency, grip assumptions, viewport variation and safe areas — the physical ergonomics of a phone in a hand. Use this whenever placing controls or buttons in a mobile app or game, whenever a tester says a control is hard to hit, hard to reach or feels laggy, whenever choosing between tap/hold/swipe input, when designing for one-handed use, and whenever a layout is being checked in a browser. Also use before shipping any touch UI, because most of these defects are invisible at the single viewport size a developer tests on.
---

# Ergonomics of a phone in a hand

Every finding here is physical: it is about hands, thumbs, screen geometry and
the gap between a finger moving and a pixel changing. None of it is knowable from
a stylesheet, which is why it survives careful code review and fails in a palm.

---

## How people actually hold phones

From observational research over 1,300 people in the wild:

| grip | share | consequence |
|---|---|---|
| One-handed | **49%** | thumb only; reach is an arc, not a rectangle |
| Cradled | **36%** | held in one hand, tapped with the other index finger or thumb |
| Two-handed | **15%** | both thumbs; typically typing or landscape play |

About **75% of all interactions are thumb-driven**. The thumb's comfortable arc
gives the standard three-zone map:

- **Green** — low and centre. Easy for everyone.
- **Yellow** — mid-screen sides. Needs a stretch.
- **Red** — the far top corners. Awkward or impossible without re-gripping, and
  the *opposite* top corner is the bad one for a left-handed player.

**Design rules that follow:**

- The primary action belongs low and centre. Vertical position matters more than
  horizontal.
- **A whole-screen target is the only control scheme that costs nothing in any
  grip, at any hand size, for either hand.** If a game can be played that way, that
  is an ergonomic asset worth protecting rather than eroding.
- Read-only elements (score, status) belong in the red zone. Controls do not.
- Never put a control a frustrated beginner needs — exit, skip, back, pause — in
  a top corner. That is precisely the population that will not re-grip to reach it.
- Check both handednesses. A control at top-right is not symmetric with one at
  top-left.

## Touch target size

The research converges tightly, and the tails matter more than the median:

- **~9.2mm is the minimum for an error rate under 4%**; ~9.6mm is the optimum
  trading accuracy against interface density. Adult finger pads are 10–14mm.
- **Children aged 7–10 miss a 7mm target almost 30% of the time**, and misses
  persist at about one in six even at 9mm targets up to age seventeen.
- **Adults over 60 need targets 20–40% larger**, and users 65+ show 40–60% higher
  error rates at standard sizes.

**The pattern that solves all three at once:** express the minimum in both
absolute and relative units — `min-height: max(46px, 3.2em)` — so targets grow
with the user's text-size setting. The player who most needs a bigger target is
usually the one who already asked for bigger text.

**Spacing is a separate requirement from size.** Two correctly-sized targets
adjacent to each other still produce mis-hits; leave a gap, and check it at the
largest text size, where things grow into each other.

**If the game area is a target, exclude it from text scaling.** Otherwise the
text-size setting silently changes difficulty, which makes an accessibility
control into a game balance control.

## Input latency

| task | threshold |
|---|---|
| **Tapping** — imperceptible below | **~24ms** |
| **Tapping** — just-noticeable difference | **~69ms** |
| **Dragging** — perceivable down to | single-digit ms |
| Commercial touchscreens, end to end | **50–200ms** |

**Bind to `pointerdown` / `pointerup`, never to `click`.** `click` fires after the
release and after the browser's disambiguation; the difference is roughly
50–100ms, which may be the entire margin between sitting under the 69ms JND and
sitting over it.

Three more rules:

- **The visual response must land on the next rendered frame**, not the next
  simulation step or the next state flush.
- **Measure the real number** with a high-frame-rate camera on actual glass —
  input to first changed pixel. It is the only way to know, and "does it feel
  instant?" is otherwise unanswerable.
- **Suppress the double-tap zoom delay** (`touch-action: manipulation` or a
  viewport that disables user scaling) or you inherit ~300ms for free.

## Viewport variation — the defect class developers cannot see

The single most common ergonomic bug in shipped mobile web is **a layout tested
at one height**.

A real example: an overlay positioned with `padding: 0 20px 21vh` — a proportion
of the viewport — while the element it had to clear was positioned from a scale
derived from the *width*. The two agreed at exactly one height.

| viewport | clearance |
|---|---|
| 390×844 | 76px |
| 390×748 | 0px |
| 390×664 | **covered** |
| 360×640 | **covered** |

844 is the phone with no browser chrome at all. **664 is the same phone with a
URL bar showing, which is the ordinary case.** Every automated check in that
project ran at 844 — the one height where the bug was invisible.

**Sweep at least four heights in the automated check, and treat the sweep as the
check rather than a detail of it.** Include: tall with no chrome, the same device
with chrome, a small phone (320×568 or 360×640), and a large or foldable.

**Also check:**

- `env(safe-area-inset-*)` on every edge-anchored element — notches, home
  indicators, and the curved corners of modern phones.
- Landscape, even if unsupported — it should degrade, not break.
- No horizontal body scroll at any size. Wide content scrolls inside its own
  container.
- Split-screen and large text together, which is where layouts collapse.

## Choosing an input scheme

| scheme | recall cost | precision cost | reach cost |
|---|---|---|---|
| Tap anywhere | none | none | none |
| Hold / release anywhere | none — if the held state is drawn | none | none |
| Tap a target | none | high (see target sizes) | high |
| Swipe / gesture | moderate — direction must be recalled | moderate | moderate |
| Two-finger or multi-touch | high | high | fails one-handed entirely |

**A hold is not automatically worse than a tap.** It is worse only when the held
state is invisible. The general rule worth adopting: *nothing may require the
player to remember something the screen is not already showing.*

---

## Output format

```
## Ergonomics review

**Grip assumption:** <what the layout assumes, and whether it holds one-handed both ways>

| control | zone | size (mm est.) | verdict |
|---|---|---|---|

**Latency:** bound to <pointerdown/click>. Measured input-to-pixel: <n>ms (target <69ms)
**Viewport sweep:** <heights tested> — <pass/fail per height>
**Safe areas:** <edges handled>
**Text-size interaction:** targets scale yes/no; game area excluded yes/no

**Findings, ranked by how many players hit them:**
```

## Common failure modes

- **Testing on the developer's own phone only** — usually a large recent device
  held in two hands at a desk.
- **Checking the stylesheet instead of the render.** Contrast, effective target
  size and overlap are all properties of rendered pixels.
- **Measuring at one viewport height.** See above; this is the big one.
- **Treating landscape as out of scope rather than as degrade-gracefully.**
- **Assuming right-handedness.** It is a coin flip which top corner is the bad one.
