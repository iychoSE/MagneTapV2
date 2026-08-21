/**
 * The reference player.
 *
 * A deterministic bot that plays the swing competently. Two jobs, and the
 * second is the more important one:
 *
 *   1. It is the seed of the persona harness M2 needs. Give it a reaction delay
 *      and an error rate and it becomes a skill tier.
 *   2. It generates REALISTIC replay fixtures. A fixed metronome input is not a
 *      player -- the first determinism fixture pressed every 190 frames and
 *      latched exactly once in a 2.7-second run, so it exercised almost none of
 *      the swing path it existed to test.
 *
 * This file is a TOOL, not the simulation. It may use whatever maths it likes.
 *
 * ---------------------------------------------------------------------------
 * WHAT WRITING THIS BOT TAUGHT ABOUT THE MECHANIC -- worth reading before
 * touching the release rule, because the first version was wrong in an
 * instructive way.
 *
 * V1 released at maximum vertical exit speed (spin*ux ~ 1), reasoning that
 * height is survival. It managed TWO latches before dying, every time.
 *
 * The reason is geometry. Exit velocity is spin * (-uy, ux) * omega * r, so
 * releasing for maximum height means uy ~ 0 and therefore vx ~ 0: you go
 * straight up, and come straight back down to where you left. You gain height
 * and no lateral position at all -- and the next anchor is somewhere else
 * across the track, so you can never reach it.
 *
 * THAT IS THE GAME'S CENTRAL TRADEOFF, arriving unprompted out of the physics:
 *
 *   release nearer the top   ->  more height, less lateral travel
 *   release nearer the side  ->  more lateral travel, less height
 *
 * You need height to outrun the rising floor and lateral travel to reach the
 * next anchor, and one release angle has to buy both. It cannot saturate --
 * every degree spent on one is taken from the other -- which is exactly the
 * property the predecessor's greed economy never had. Recorded properly in
 * design/REJECTED.md and design/BRIEF.md.
 *
 * So the bot AIMS: it projects where releasing now would take it and lets go
 * when that trajectory actually reaches the next anchor.
 * ---------------------------------------------------------------------------
 */
import {
  CAM_FOLLOW, GRAVITY, LATCH_RANGE, SWING_OMEGA, TRACK_MAX, TRACK_MIN,
  anchorAt, createSim, press, release, step,
} from "../../packages/sim/dist/index.js";

/** How close the projected flight must pass to count as reaching an anchor. */
const AIM_TOLERANCE = 0.85;
/** How far ahead to project a release, in frames. */
const PROJECT_FRAMES = 500;

/**
 * If we released this frame, would the flight pass within reach of `target`?
 * Returns the closest approach, in units.
 *
 * Mirrors the sim's airborne integration exactly -- same order of operations,
 * same wall clamping -- because a projection that disagrees with the simulation
 * is worse than no projection at all.
 */
function closestApproachAfterRelease(s, target) {
  const speed = SWING_OMEGA * s.r;
  let x = s.x;
  let y = s.y;
  let vx = s.spin * -s.uy * speed;
  let vy = s.spin * s.ux * speed;
  let camY = s.camY;
  let best = Infinity;

  for (let i = 0; i < PROJECT_FRAMES; i++) {
    vy = vy - GRAVITY;
    x = x + vx;
    y = y + vy;
    if (x < TRACK_MIN) { x = TRACK_MIN; if (vx < 0) vx = 0; }
    if (x > TRACK_MAX) { x = TRACK_MAX; if (vx > 0) vx = 0; }

    const target_ = y - CAM_FOLLOW;
    const floor = camY + 0.22;
    camY = target_ > floor ? target_ : floor;

    const dx = x - target.x;
    const dy = y - target.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < best) best = d;

    if (y < camY) break;          // died on the way; anything after is fiction
  }
  return best;
}

/** The lowest-indexed anchor above the player that has not been spent. */
function nextTarget(s) {
  const from = Math.floor((s.y - 26) / 40);
  for (let i = Math.max(0, from); i < from + 6; i++) {
    if (s.spent.has(i)) continue;
    if (i === s.anchorIndex) continue;
    const a = anchorAt(s.seed, i);
    if (a.y > s.y - 4) return a;
  }
  return null;
}

/**
 * Play a full run and record what was pressed.
 *
 * Returns the event list in replay form -- a strictly ascending flat array,
 * even indices press, odd indices release -- alongside the live result, so a
 * caller can check that replaying the recording reproduces the live run. That
 * equivalence is the entire client/server contract in one assertion.
 */
export function playWithBot(seed, { maxFrames = 36000, aim = AIM_TOLERANCE } = {}) {
  const s = createSim(seed);
  const events = [];
  let holding = false;
  let swungFor = 0;

  while (!s.dead && s.frame < maxFrames) {
    if (!s.latched && !holding) {
      press(s);
      events.push(s.frame);
      holding = true;
    } else if (s.latched && holding) {
      swungFor++;
      const target = nextTarget(s);
      let letGo = false;
      if (target) {
        letGo = closestApproachAfterRelease(s, target) <= LATCH_RANGE * aim;
      }
      // A full revolution without a viable exit means no release angle reaches
      // the next anchor. Let go at the top anyway -- dying while still attached
      // teaches the harness nothing.
      if (!letGo && swungFor > 300 && s.spin * s.ux >= 0.98) letGo = true;
      if (letGo) {
        release(s);
        events.push(s.frame);
        holding = false;
        swungFor = 0;
      }
    }
    step(s);
  }

  return {
    events,
    live: { frames: s.frame, latches: s.latches, camY: s.camY, cause: s.cause, x: s.x, y: s.y },
  };
}

/**
 * Full-precision trajectory of a replay. This is what must be identical between
 * two runs, between two engines, and between a client and the server.
 */
export function trace(replay) {
  const s = createSim(replay.seed);
  const out = [];
  let next = 0;
  while (!s.dead) {
    while (next < replay.events.length && replay.events[next] === s.frame) {
      if ((next & 1) === 0) press(s); else release(s);
      next++;
    }
    step(s);
    out.push(
      `${s.frame} ${s.x.toExponential(17)} ${s.y.toExponential(17)} ` +
      `${s.vx.toExponential(17)} ${s.vy.toExponential(17)} ` +
      `${s.camY.toExponential(17)} ${s.latched ? 1 : 0} ${s.anchorIndex}`,
    );
  }
  return out.join("\n");
}
