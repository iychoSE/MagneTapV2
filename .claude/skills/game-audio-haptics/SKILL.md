---
name: game-audio-haptics
description: Designs a game's audio and haptic feedback for the reality that most mobile players are muted — sound-off-first design, cue hierarchy, haptic vocabulary, the iOS web vibration gap, and audio that never carries information alone. Use this whenever adding sound effects, music, audio cues or vibration; when a player says they missed a cue or did not notice something happening; when planning what feedback an event needs; and when auditing whether the game works with the sound off. Also use when choosing where haptics should differ by cause, since one buzz for every outcome wastes the channel.
---

# Audio and haptics on a device that is probably muted

The founding fact: **only about 25–40% of mobile players play with the sound
on.** Sound is the first thing reduced or muted on a phone. So audio is a bonus
channel, and anything that relies on it alone is invisible to the majority.

That reframes the whole discipline:

> **Design the game to be complete in silence, then add audio as amplification.**
> Never as carriage.

---

## The rule that follows

**Nothing may be announced by sound alone.** Every audio cue needs a visual or
haptic partner. This is simultaneously a game design rule, an accessibility
requirement (`game-accessibility-audit`) and, in the EU, part of a legal
obligation.

**Playtest early with audio disabled** to find where visual communication is
missing. It is the single cheapest audit in this skill and almost nobody runs it.

## The haptic channel — and the gap that breaks it

Haptics reach the player whose sound is off, which on a phone in public is most
of them. That makes haptics the primary non-visual channel on mobile, not a
garnish.

**The gap you must plan around: `navigator.vibrate` is unimplemented in Safari on
iOS.** A web game therefore has **no haptic channel at all on iPhone** — the
platform that over-indexes on spend and on the "show a friend" moment.

Consequences to decide deliberately, not discover at playtest:

- **The visual channel must carry everything on iOS web.** Whatever haptics do,
  something visible must do too.
- Native iOS builds have full haptics (Core Haptics / `UIFeedbackGenerator`), so
  this is a *web* limitation and a reason a native wrapper might earn its place.
- Do not silently degrade. Detect support, and where a cue matters, ensure the
  visual partner is strong enough to stand alone.

## A haptic vocabulary

One buzz for every outcome wastes the channel. Give haptics the same axes you
would give sound — **abruptness, duration, and repetition** — and use them to
distinguish *cause*, so the player learns what happened without looking.

| event class | pattern | reads as |
|---|---|---|
| Confirm / pickup | one very short tick (~10ms) | "got it" |
| Milestone / chain step | short tick, rising repetition | "building" |
| Sharp failure (struck, hit) | one abrupt strong pulse | "impact" |
| Drawn-out failure (dragged, pulled in) | a longer pulse or a ramp | "I lost control" |
| Near miss / graze | the faintest tick available | "close" |

Keep the whole vocabulary to four or five patterns. More than that and none of
them are learned.

**Respect the setting.** Haptics need their own toggle, separate from sound, and
should be off in whatever the platform's reduced-feedback mode is.

## Audio design, for the minority who hear it

**Cue hierarchy first.** Decide what the player must hear before writing any
sound. A typical priority order for an action game:

1. Failure and its cause
2. Reward acquired
3. Threat approaching — this is the one most often missing, and it is the one
   audio is uniquely good at, because it can announce something off-screen
4. Chain/multiplier state changes
5. UI confirmations
6. Ambience

**Threat announcement is where audio earns its keep.** In one project the largest
structure in the game arrived silently and a closing hazard had no sound — a
threat with no cue. Audio is the only channel that can reach a player whose eyes
are elsewhere.

**Practical rules:**

- **Mix for a phone speaker.** Tiny drivers, almost no bass, often one channel,
  frequently in a noisy room. Check on the actual hardware; monitors lie.
- **Vary repeated sounds** — pitch and sample rotation — or a sound heard twenty
  times a run becomes an irritant.
- **Duck or omit under rapid repetition.** Twenty overlapping pickups is noise.
- **Escalate with stakes.** A chain at 5× must sound different from 1×, or the
  audio is not carrying the state.
- **Never start audio before a user gesture** — browsers block it, and the first
  gesture is where you initialise the context.
- **Keep the download small.** Synthesised audio (WebAudio oscillators and
  envelopes) costs bytes rather than megabytes and is often the right answer for
  a small game; it also sidesteps the sample-licensing questions in
  `game-legal-compliance`.
- **Silence is a design tool.** A moment of true silence before an impact makes
  the impact land. Continuous music makes everything the same size.

## What each event should have

Use this as the checklist when adding any event:

```
| event | visual | audio | haptic | works with sound off? | works on iOS web? |
```

If the last two columns are not both "yes", the event is not finished.

---

## Output format

```
## Audio & haptics review

**Sound-off pass:** played with audio disabled — cues missed: <list>
**Cue hierarchy:** <ordered list, and what is missing from it>

| event | visual | audio | haptic | sound-off OK | iOS web OK |
|---|---|---|---|---|---|

**Haptic vocabulary:** <patterns in use> — distinguishable? yes/no
**iOS web gap:** <what compensates>
**Mix check:** tested on <device> speaker: yes/no
**Settings:** sound toggle / haptics toggle / respects platform reduced-feedback

**Ranked recommendations:**
```

## Common failure modes

- **Designing audio-first**, then discovering most players never hear it.
- **One haptic pattern for every outcome**, which teaches nothing.
- **Assuming vibration works on iPhone web.** It does not.
- **Mixing on headphones or monitors** and shipping something inaudible on a
  phone speaker.
- **Silent threats.** The biggest thing in the game arriving with no announcement.
- **Music that never stops**, which flattens every event to the same size.
