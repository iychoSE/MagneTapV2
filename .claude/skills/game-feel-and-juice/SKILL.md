---
name: game-feel-and-juice
description: Designs and reviews game feel — the responsiveness, feedback and polish layer that makes an action satisfying — plus the visual readability rules that decide whether a player can parse a moving scene at all. Use this whenever a game is described as feeling flat, floaty, unsatisfying, mushy or dead; when adding hit effects, screen shake, particles, trails or animation; when an object is being drawn or redrawn; when players misread what an object does; and whenever polish is being scheduled. Also use when deciding what to work on next in a game that plays correctly but is not fun, because feel is usually the highest-return work available.
---

# Game feel, and whether the screen can be read

Two connected disciplines. **Feel** is whether an action is satisfying.
**Readability** is whether the player can tell what is happening. Feel without
readability is noise; readability without feel is a spreadsheet.

The research is blunt about the stakes: **feel is the single biggest reason
players keep playing, and it must be tested early rather than bolted on at the
end.** It is also, in most architectures, the cheapest work available.

---

## Check first: is juice free in this architecture?

In any project where a simulation is verified, replayed, ported or version-locked,
find out whether the **renderer is decoupled from the simulation**. If it is —
and it usually is in well-built projects — then:

> Every unit of game feel is free: it invalidates no replay, breaks no
> determinism, needs no config-version bump, and needs no mirrored port.

That is a strategically important fact and worth stating explicitly in planning.
It means the highest-return retention lever is also the lowest-risk change in the
codebase, and teams routinely under-invest in it because it *feels* frivolous
next to systems work.

## The components of feel, in order of return

1. **Responsiveness.** The input answers on the next rendered frame. Bind to
   `pointerdown`, not `click` (~50–100ms). Tap latency is imperceptible below
   ~24ms with a JND around ~69ms — see `mobile-ergonomics-review`.
2. **Anticipation and follow-through.** A moment of wind-up before an action and
   a settle after it. This is what separates "the value changed" from "something
   happened".
3. **Impact.** At the moment of contact: a hitstop or freeze frame of 2–4 frames,
   a scale punch, a flash. Hitstop is the highest-return single effect in most
   action games and costs nothing.
4. **Persistence.** Trails, afterimages, debris that lingers. Evidence that the
   world remembers.
5. **Escalation.** The feedback grows with the stakes — a chain at 5× must look
   and sound different from a chain at 1×, or the number is the only difference
   and numbers are not felt.
6. **Sound and haptics.** See `game-audio-haptics` — and note that most mobile
   players are muted, so haptics and visuals must carry it alone.
7. **Camera.** Shake, push-in, and a slight lead in the direction of travel. Use
   sparingly; shake is a trigger for motion sensitivity and must respect
   `prefers-reduced-motion` without losing the information it carried.

Surveys of shipped work find animation present in ~74% of cases, particles ~21%,
audio feedback ~6% and screen shake ~1% — **the cheap channels are the
under-used ones**. And usefully, experiments find **juicy text effects rate about
as well as particle effects** at a fraction of the cost, so a well-timed number
popping out of an object is not a poor substitute for a particle system.

## Readability — the rules that stop players misreading a scene

These came out of repeated redraws of objects that players kept misinterpreting.

**Draw what a thing does, not what it is.** An inert pickup drawn as a faded
*solid* shape read to testers as *"a solid object you should bounce off"* — and
then they passed through it. The fix was to make it hollow.

**Silhouette is the channel that survives motion.** Rasterise your objects at true
size and measure **silhouette overlap** against the player's own marker. In one
project, solid shapes scored 72–76% overlap with the avatar; putting a hole in
the reward took it to 59% and raised colour distance from under 25 to 49. Shape
separation is measurable, not a matter of taste.

**A symmetric outline in a flat colour describes two motions equally, and the eye
takes the simpler one.** A rotating ring read as a pulse for exactly this reason.
The fix was lighting one arc and shading the other, **swapping every half turn** —
evidence of a second face that a squeeze cannot produce.

**The more physically literal version is often the useless one.** In that same
case, shading by true depth put the cue on the frames where the object was
thinnest and had least surface to carry it. It measured as present and looked
like nothing. Prefer the reading that is legible over the one that is correct.

**Effect amplitude is bounded by the visibility floor**, not by taste. Raking a
shade across an object can push part of it below the 3:1 contrast a gameplay
object must clear. Sweep it across every palette and take the largest value that
still clears — in one project that was 0.24, where 0.28 was already through the
floor.

**Never let a UI overlay cover the object the player is watching**, and check that
at more than one viewport height (`mobile-ergonomics-review`).

## Testing feel

- **A/B it with testers**, feel on versus off, same build. If nobody can tell,
  the implementation is wrong — not the theory.
- **Film it.** Step through the moment frame by frame. Most feel problems are
  visible in a filmstrip and invisible at speed.
- **Measure the cue you claim to have added.** If you added a brightness swing,
  measure the luminance delta between frames. One project's spin cue measured
  14.9 units against a floor of 18 — present, and not enough to see.
- **Test with audio off**, which is the median condition on mobile.
- **Test at real size on a real phone.** A 48px object magnified on a monitor is a
  different object.

## Art direction, briefly

- **One visual idea, executed consistently**, beats several executed well.
- **Readability outranks beauty** in a game the player must parse in under a
  second. If they conflict, readability wins and it is not close.
- **Derive UI illustrations from the real objects** rather than hand-authoring
  them. Hand-authored diagrams drift: one project's teaching card showed opposite
  states while its caption described matching ones. Derivation makes that
  contradiction unrepresentable.
- **Colour means one thing.** If colour encodes a game property, it cannot also
  be decorative — see `game-accessibility-audit`.

---

## Output format

```
## Feel review — <moment or object>

**Architecture check:** renderer decoupled from sim? yes/no → juice is free/costly

| component | present? | notes |
|---|---|---|
| Response on next frame | | |
| Anticipation / follow-through | | |
| Impact (hitstop, punch, flash) | | |
| Persistence | | |
| Escalation with stakes | | |
| Audio | | |
| Haptics (and the iOS gap) | | |
| Camera | | |

**Readability:**
silhouette overlap vs avatar <n>%  ·  contrast <n>:1 (floor 3:1)  ·
cue amplitude measured <n> against floor <n>
Misreading risk: <what a player might think this object does>

**Reduced-motion path:** <what replaces each effect, and what information it carries>
**Ranked recommendations:** <cheapest first>
```

## Common failure modes

- **Scheduling polish last**, when it is the thing most likely to decide whether
  anyone plays a second time.
- **Adding effects without measuring them.** "It's in there" is not "it's
  visible".
- **Amplitude chosen by eye** and pushed through the contrast floor.
- **Reduced motion that removes information** rather than re-carrying it.
- **Confusing more effects with better feel.** One well-timed hitstop beats a
  particle system.
- **Testing on a monitor.** Everything reads at 4× size.
