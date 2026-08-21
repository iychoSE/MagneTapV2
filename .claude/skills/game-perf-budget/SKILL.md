---
name: game-perf-budget
description: Sets and enforces a mobile performance budget — frame time, sustained versus peak throughput, thermal throttling, memory ceilings, battery draw, load time and device tiering. Use this whenever frame rate drops or stutters, whenever someone reports the game getting slower over time or the phone getting hot, when choosing a render target or resolution, when adding particles/effects/objects to a scene, before shipping to low-end devices, and whenever profiling. Also use when writing a performance regression check, because a benchmark that measures thirty seconds of play measures the wrong thing.
---

# A mobile performance budget

The defining fact of mobile performance is that **peak and sustained are
different targets**, and almost every benchmark measures the wrong one.

> A game running at peak GPU clock sustains it for about **2–5 minutes on a
> flagship**, and throttling can begin within **60–90 seconds on a budget
> device**. After that the OS reduces clocks to cool the chip, and frames start
> stuttering.

A profiling run of thirty seconds shows you a device that has not yet got hot.

---

## The budget

Set these numbers explicitly, per device tier, and put them in a check.

| quantity | 60fps target | 30fps target | note |
|---|---|---|---|
| **Frame time** | **~10.8ms** working budget | ~21.6ms | the wall is 16.7 / 33.3ms; leave headroom for the OS, compositor and GC |
| **Sustained frame time** | same, after **10 minutes** | same | this is the number that matters |
| **Memory** | set a hard ceiling per tier | | exceeding it gets you killed by the OS, not slowed |
| **Cold load to interactive** | under 3s on mid-tier | | past 5s, measurable install/session loss |
| **Battery** | 60fps costs roughly **2× the power of 30fps** | | a deliberate choice, not a default |

**Decide 30 versus 60 deliberately.** Capping at 30 drastically reduces thermal
output and roughly halves power draw. For a game where input latency is the
product — anything twitch-based — 60 is worth the heat. For anything else it
often is not. Note that most mobile games do not actually sustain 60 even when
the display is 60Hz.

## Device tiering

Pick three tiers and name real devices in each: a **low** (several years old,
budget silicon), a **mid** (the volume device in your analytics), and a **high**.
Budget separately for each; a single budget either wastes the high-end or
excludes the low-end.

Derive the tiers from **install data by device model** once you have any. Before
that, use market share for your target regions — which for a casual title usually
means the low tier matters far more than a developer's intuition suggests.

## How to profile so the numbers mean something

1. **Profile on real devices, never only in a desktop browser or emulator.**
   Desktop numbers tell you about your algorithm and nothing about the phone.
2. **Profile at depth and at duration.** Take the sample after the scene is at
   its heaviest *and* after the device has been running long enough to throttle.
   One project's "deep" performance sample was taken at 8m of a 300m+ track and
   had to be redone.
3. **Report median and worst frame, not mean.** Mean frame time hides exactly the
   stutters players notice. A median of 16.7ms with a worst of 17.1ms is a
   different game from the same median with a worst of 60ms.
4. **Count what is live.** Object counts, draw calls, allocations per frame.
   Attribute cost to a cause rather than to a total.
5. **Test with the OS being hostile:** low battery mode, background apps,
   thermal soak, and a device that has been in a pocket.

## The usual causes, roughly in order of how often they are the answer

- **Allocation in the frame loop.** Garbage collection is the classic source of
  periodic stutter in JS and C#. Pool objects; reuse arrays; do not allocate in
  the hot path.
- **Overdraw.** Large translucent layers stacked over the scene are cheap to
  write and expensive to composite.
- **Layout thrash** — reading a computed layout property after writing one, in a
  loop.
- **Canvas state changes and per-object shader/state switches.** Batch by state.
- **Texture memory** — usually the reason for an OS kill rather than a slowdown.
- **Doing simulation work in the render callback**, or vice versa.
- **Not decoupling simulation from rendering.** A fixed-step simulation with an
  accumulator, and rendering interpolated between steps, makes frame rate
  independent of physics and is worth doing early.

## Levers, cheapest first

1. **Cap the frame rate.** The single largest thermal lever.
2. **Dynamic resolution scaling** — lower the render resolution during heavy
   scenes. Usually invisible in motion, and it targets exactly the GPU-bound
   spikes that cause heat.
3. **Cull aggressively.** Anything off-screen or too small to resolve.
4. **Reduce effect density** before reducing effect quality; ten cheap particles
   read better than one expensive one on a small screen.
5. **Cap device pixel ratio.** Rendering at 3× on a phone is often invisible and
   always expensive; 2× is usually indistinguishable in the hand.
6. **`requestAnimationFrame`, always** — never a timer — for consistent pacing.

## Lifecycle, which is a performance concern on mobile

- **Backgrounding mid-session must pause cleanly and resume with no state lost.**
  It is the single most common interruption on a phone.
- Note a real trap: a bare `visibilitychange` event does not itself set
  `document.hidden` in every harness, so a naive probe can report backgrounding
  as broken when it works. Verify the probe before believing it.
- Release audio contexts and stop the loop when hidden — a game running in a
  background tab is a battery complaint and eventually an uninstall.

---

## Writing the regression check

- **Assert the budget, not a snapshot.** "Median frame under 10.8ms at depth on
  the mid tier" survives; "frame time equals 8.2ms" does not.
- **Run it at depth and after a soak**, or it is measuring the easy case.
- **Control-test it**: add a deliberate stall and confirm it goes red.
- Track **crash-free session rate** alongside frame time; above **99.5%** over the
  last 1,000 sessions is a reasonable release bar.

## Output format

```
## Performance budget report

**Tiers:** low <device>, mid <device>, high <device>

| tier | median frame | worst frame | after 10min soak | memory peak | cold load |
|---|---|---|---|---|---|

**Live object count at worst frame:** <n>    **Draw calls:** <n>
**Allocation per frame in the hot path:** <bytes, or "none">
**Backgrounding:** pauses / resumes / state preserved — yes/no
**Crash-free session rate:** <n>%

**Budget verdict per tier:** PASS / FAIL
**Top three costs, attributed:** <cause → ms>
**Recommended levers, cheapest first:**
```

## Common failure modes

- **Benchmarking a cold device.** The most common mistake in the discipline.
- **Optimising the mean.** Players feel the worst frame.
- **Testing only the highest-end device**, which is the one nobody in your
  audience is holding.
- **Adding a frame counter and calling it profiling.** Attribute cost to causes,
  or you will optimise the wrong thing confidently.
- **Treating a stutter as random.** Periodic stutter is almost always GC or a
  texture upload, and both are findable.
