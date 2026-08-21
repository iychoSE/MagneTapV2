/**
 * The simulation. ONE DECISION, REPEATED: where do you let go?
 *
 * DETERMINISM IS THE WHOLE CONTRACT HERE. A server re-runs every submitted run
 * from its press/release frames and derives the score itself, so this file must
 * produce bit-identical results on every engine. That means:
 *
 *   - only + - * / and sqrt (see determinism.ts for why)
 *   - no Math.cos/sin/atan2 -- the rotation constants are literals
 *   - no wall-clock time, no frame delta
 *   - every tie-break explicit and ordered
 *
 * Rendering is decoupled and may use whatever maths it likes.
 */
import {
  ANCHOR_BUDGET, ANCHOR_SPACING, ANCHOR_X_MAX, ANCHOR_X_MIN, ANCHOR_Y0,
  RELATCH_COOLDOWN,
  CAM_FOLLOW, GRAVITY, LATCH_BEHIND, LATCH_RANGE, LIMITS,
  MIN_LATCH_RADIUS, SCORE_DISTANCE_WEIGHT, SCROLL_MIN,
  START_VX, START_VY, START_X, START_Y,
  SWING_COS, SWING_OMEGA, SWING_SIN,
  TRACK_MAX, TRACK_MIN,
} from "./constants.js";
import { sqrt } from "./determinism.js";
import { mulberry32 } from "./rng.js";

export type DeathCause = "none" | "fell-behind" | "frame-budget" | "out-of-anchors";

export interface Anchor {
  /** Band index. Stable, and the tie-break key when two are equidistant. */
  index: number;
  x: number;
  y: number;
}

export interface SimState {
  frame: number;
  seed: number;

  x: number;
  y: number;
  vx: number;
  vy: number;

  latched: boolean;
  /** Band index of the anchor we are tethered to; -1 when airborne. */
  anchorIndex: number;
  /** Tether length, frozen at latch. */
  r: number;
  /** Unit vector from anchor to player. Renormalised every frame. */
  ux: number;
  uy: number;
  /** Rotation direction, +1 or -1. Taken from the velocity at latch. */
  spin: number;

  /** Anchors already released. An anchor is spent for the rest of the run. */
  spent: Set<number>;

  /** Frames until the hook can fire again. Set on release, ticks to zero. */
  cooldown: number;

  /** Bottom edge of the view. Monotonic non-decreasing. Falling below it kills. */
  camY: number;

  latches: number;
  dead: boolean;
  cause: DeathCause;
}

/**
 * Where anchor `i` is.
 *
 * A PURE FUNCTION OF (seed, index), deliberately, rather than a value pulled
 * from a sequential RNG stream. A stream would make an anchor's position depend
 * on how many draws happened before it, which couples generation order to
 * layout and makes any future change to the generator reshuffle the whole
 * track. Hashing the index instead means anchors can be computed on demand, in
 * any order, and a change elsewhere cannot move them.
 */
export function anchorAt(seed: number, index: number): Anchor {
  // 0x9E3779B1 is the golden-ratio constant used for index mixing; the point is
  // that adjacent indices produce unrelated streams rather than adjacent ones.
  const rnd = mulberry32((seed ^ ((index * 0x9e3779b1) | 0)) >>> 0);
  rnd(); // discard the first draw: mulberry32's first output correlates with the seed
  const x = ANCHOR_X_MIN + rnd() * (ANCHOR_X_MAX - ANCHOR_X_MIN);
  const y = ANCHOR_Y0 + index * ANCHOR_SPACING;
  return { index, x, y };
}

export function createSim(seed: number): SimState {
  return {
    frame: 0,
    seed: seed >>> 0,
    x: START_X, y: START_Y, vx: START_VX, vy: START_VY,
    latched: false, anchorIndex: -1, r: 0, ux: 0, uy: 0, spin: 1,
    spent: new Set<number>(),
    cooldown: 0,
    camY: START_Y - CAM_FOLLOW,
    latches: 0,
    dead: false, cause: "none",
  };
}

/** Distance covered, in track units. The bottom edge is the honest metronome. */
export function distance(s: SimState): number {
  return s.camY - (START_Y - CAM_FOLLOW);
}

export function scoreOf(s: SimState): number {
  return Math.floor(distance(s) * SCORE_DISTANCE_WEIGHT);
}

/** Anchors the run has left. The renderer's most important readout after the arc. */
export function anchorsLeft(s: SimState): number {
  const left = ANCHOR_BUDGET - s.latches;
  return left > 0 ? left : 0;
}

/**
 * The band indices whose anchors could possibly be in reach this frame.
 *
 * Anchors sit at a fixed pitch, so the candidate range is arithmetic rather
 * than a scan of every anchor ever generated.
 */
function candidateRange(y: number): { lo: number; hi: number } {
  const loY = y - LATCH_RANGE;
  const hiY = y + LATCH_RANGE;
  let lo = Math.floor((loY - ANCHOR_Y0) / ANCHOR_SPACING);
  let hi = Math.ceil((hiY - ANCHOR_Y0) / ANCHOR_SPACING);
  if (lo < 0) lo = 0;
  if (hi < 0) hi = -1;
  return { lo, hi };
}

/**
 * Attach to the nearest eligible anchor, if there is one.
 *
 * ELIGIBILITY, and every clause matters:
 *   - within LATCH_RANGE
 *   - not more than LATCH_BEHIND below the player, so a missed anchor stays missed
 *   - not already spent this run
 *   - and the run still has anchors left in its budget
 *
 * SELECTION IS A SEPARATE, PURE QUERY (`latchTargetAt`) so the client can ask
 * "what would a press catch here?" without simulating a press and without
 * carrying its own copy of the rule. Same reason `ballisticStep` was extracted:
 * a second implementation of an eligibility rule is a second chance to disagree.
 *
 * NEAREST WINS; TIES BREAK BY ASCENDING INDEX. The tie-break is not decoration:
 * a tie resolved by iteration order is a replay divergence that shows up in one
 * run in a thousand, on someone else's machine, and cannot be reproduced.
 */
/**
 * Could this run still produce a latch, ever?
 *
 * False means the player is a spectator: the hook cannot fire again and nothing
 * they do changes the outcome. The run should end there rather than play out a
 * fall nobody is participating in.
 */
function anyLatchPossible(s: SimState): boolean {
  if (s.latches >= ANCHOR_BUDGET) return false;
  if (s.vy >= 0) return true;   // still rising: an anchor may yet come into reach

  /*
   * Falling. Project the rest of the fall and ask whether the hook ever fires.
   * Testing only VERTICAL position was the first attempt and it barely helped:
   * an anchor can sit inside the vertical band and still be far out of reach
   * sideways, so five of eight seeds kept their 255-379 dead frames. The honest
   * question is whether a latch happens, and the cheapest way to answer it is
   * to run the fall and look.
   */
  const p: Ballistic = { x: s.x, y: s.y, vx: s.vx, vy: s.vy };
  const probe: SimState = { ...s, spent: s.spent };
  let camY = s.camY;
  for (let i = 0; i < 600; i++) {
    ballisticStep(p);
    camY = floorStep(camY, p.y);
    if (p.y < camY) return false;            // the floor gets there first
    probe.x = p.x; probe.y = p.y; probe.vx = p.vx; probe.vy = p.vy;
    if (latchTargetAt(probe) >= 0) return true;
  }
  return false;
}

export function latchTargetAt(s: SimState): number {
  // Out of budget: the hook is spent for the rest of the run. Holding does
  // nothing from here, which is the intended feeling -- you committed your
  // anchors and now you are living with the arc you chose.
  if (s.latches >= ANCHOR_BUDGET) return -1;

  const { lo, hi } = candidateRange(s.y);
  let bestIndex = -1;
  let bestD2 = 0;

  for (let i = lo; i <= hi; i++) {
    if (s.spent.has(i)) continue;
    const a = anchorAt(s.seed, i);
    if (a.y < s.y - LATCH_BEHIND) continue;
    const dx = s.x - a.x;
    const dy = s.y - a.y;
    const d2 = dx * dx + dy * dy;
    if (d2 > LATCH_RANGE * LATCH_RANGE) continue;
    // Strictly-less keeps the LOWEST index on an exact tie.
    if (bestIndex < 0 || d2 < bestD2) {
      bestIndex = i; bestD2 = d2;
    }
  }
  return bestIndex;
}

function tryLatch(s: SimState): void {
  const bestIndex = latchTargetAt(s);
  if (bestIndex < 0) return;

  const target = anchorAt(s.seed, bestIndex);
  const bestDx = s.x - target.x;
  const bestDy = s.y - target.y;
  const bestD2 = bestDx * bestDx + bestDy * bestDy;

  let r = sqrt(bestD2);
  if (r < MIN_LATCH_RADIUS) r = MIN_LATCH_RADIUS;

  // Unit vector from anchor to player. Recomputed from the clamped radius so
  // position and tether length agree from the very first swung frame.
  const inv = 1 / sqrt(bestD2 > 0 ? bestD2 : 1);
  let ux = bestDx * inv;
  let uy = bestDy * inv;
  if (bestD2 === 0) { ux = 0; uy = 1; }   // degenerate: pick a fixed direction

  /*
   * Which way round do we go?
   *
   * The cross product of the tether and the current velocity. Taking the
   * direction the player was ALREADY travelling is what makes a latch feel like
   * momentum being captured rather than the player being snapped onto a rail.
   * Get this wrong and the game feels broken in a way that is hard to name.
   *
   * Zero means the velocity is purely radial -- falling straight onto an anchor
   * directly above or below. There is no "already going" to preserve, so it
   * needs a stated default rather than whatever sign(0) happens to give.
   */
  const cross = bestDx * s.vy - bestDy * s.vx;
  const spin = cross < 0 ? -1 : 1;

  s.latched = true;
  s.anchorIndex = bestIndex;
  s.r = r;
  s.ux = ux;
  s.uy = uy;
  s.spin = spin;
  s.latches = s.latches + 1;
}

/**
 * Release: let go. The tangential velocity is already live in vx/vy.
 *
 * THE ONLY INPUT IN THE GAME. There is deliberately no press: the hook fires by
 * itself at the first anchor it can reach (see step). That was measured rather
 * than assumed -- at the shipped anchor pitch and reach there is almost always
 * exactly ONE catchable anchor, so asking the player to choose cost an action
 * and settled nothing.
 *
 * Making it implicit is not only a UX simplification. A press the player cannot
 * influence is fully determined, so carrying press frames in a replay would
 * mean the verified format admitted inputs the game does not offer -- a client
 * could submit a late press to skip an anchor and the server would accept it.
 * The rules and the format now agree, and a replay is exactly the frames the
 * player let go on.
 */
export function release(s: SimState): void {
  if (s.dead) return;
  if (s.latched) {
    s.spent.add(s.anchorIndex);
    s.latched = false;
    s.anchorIndex = -1;
    s.cooldown = RELATCH_COOLDOWN;
  }
}

/**
 * Anything that flies. `SimState` satisfies this structurally, which is the
 * point: the projection and the simulation operate on the same shape.
 */
export interface Ballistic {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/**
 * Advance one airborne frame.
 *
 * THIS IS THE ONLY BALLISTIC INTEGRATION IN THE PROJECT, and it must stay that
 * way. It was extracted because there were already two copies -- the simulation
 * and the reference bot's aiming projection -- and M1 was about to add a third
 * in the renderer, to draw the arc the player is choosing.
 *
 * Three copies of the same physics means three chances to disagree, and only
 * one of them is the truth. A drawn trajectory that differs from the flight the
 * player actually takes is worse than drawing nothing: it teaches a rule the
 * game does not honour. Sharing the function makes that class of bug
 * unrepresentable rather than merely tested for.
 */
export function ballisticStep(p: Ballistic): void {
  p.vy = p.vy - GRAVITY;
  p.x = p.x + p.vx;
  p.y = p.y + p.vy;

  // Side walls stop you without killing you. Being killed by the edge of the
  // world is not a decision the player made.
  if (p.x < TRACK_MIN) { p.x = TRACK_MIN; if (p.vx < 0) p.vx = 0; }
  if (p.x > TRACK_MAX) { p.x = TRACK_MAX; if (p.vx > 0) p.vx = 0; }
}

/**
 * Advance the rising floor one frame. Monotonic by construction: the result is
 * never below the previous value plus the minimum scroll.
 */
export function floorStep(camY: number, y: number): number {
  const target = y - CAM_FOLLOW;
  const floor = camY + SCROLL_MIN;
  return target > floor ? target : floor;
}

/**
 * The flight the player would take if they released this frame.
 *
 * THIS IS THE CENTRAL FUNCTION OF THE UNTIMED DESIGN. The player drags around
 * the arc, this is drawn, and they let go when they like what they see. The
 * height-versus-lateral tradeoff is invisible until something renders it, and
 * this is the something.
 *
 * Exact by construction rather than by approximation: while latched, `vx`/`vy`
 * already hold the live tangential velocity, and `release()` does not touch
 * them. So projecting is the same arithmetic, in the same order, on the same
 * numbers -- and `verify:swing` asserts the two agree bit for bit, with a
 * control that fails when they are allowed to drift apart.
 *
 * Returns positions only. What to draw with them is the renderer's business.
 */
export function projectRelease(s: SimState, frames: number): Ballistic[] {
  const p: Ballistic = { x: s.x, y: s.y, vx: s.vx, vy: s.vy };
  const out: Ballistic[] = [];
  let camY = s.camY;
  for (let i = 0; i < frames; i++) {
    ballisticStep(p);
    camY = floorStep(camY, p.y);
    out.push({ x: p.x, y: p.y, vx: p.vx, vy: p.vy });
    // Past the floor the flight is fiction -- the run would already be over.
    if (p.y < camY) break;
  }
  return out;
}

/** Advance exactly one 1/120 step. */
export function step(s: SimState): void {
  if (s.dead) return;

  // The hook fires by itself, once it has re-armed. No input decides this.
  if (s.cooldown > 0) s.cooldown = s.cooldown - 1;
  else if (!s.latched) tryLatch(s);

  if (s.latched) {
    /*
     * Rotate the tether by a fixed angle, then renormalise.
     *
     * THE RENORMALISATION IS LOAD-BEARING. Repeated multiplication by a fixed
     * rotation matrix drifts in magnitude. Over one swing that is invisible;
     * over a long run it is not, and it is exactly the kind of drift that
     * diverges a replay only sometimes. verify:determinism control-tests this
     * by running the same swing with it removed.
     */
    const sn = s.spin * SWING_SIN;
    const nx = s.ux * SWING_COS - s.uy * sn;
    const ny = s.ux * sn + s.uy * SWING_COS;
    const len = sqrt(nx * nx + ny * ny);
    s.ux = nx / len;
    s.uy = ny / len;

    const a = anchorAt(s.seed, s.anchorIndex);
    s.x = a.x + s.r * s.ux;
    s.y = a.y + s.r * s.uy;

    // Tangential velocity, kept live so a release needs no extra maths and so
    // the renderer can draw where you would go.
    const speed = SWING_OMEGA * s.r;
    s.vx = s.spin * -s.uy * speed;
    s.vy = s.spin * s.ux * speed;
  } else {
    ballisticStep(s);
  }

  s.camY = floorStep(s.camY, s.y);

  s.frame = s.frame + 1;

  /*
   * OUT OF ANCHORS AND AIRBORNE: the run is over NOW, not when the floor
   * eventually arrives.
   *
   * Reported as "mechanics stop working after around 280m", and that is exactly
   * what it was: the fifth anchor is typically spent around 270m, after which
   * latchTargetAt can only ever return -1, and the player fell for a measured
   * mean of 2.5 seconds -- up to 3.2 -- with every control inert.
   *
   * The general property is "can this run still produce a latch at all?" -- the
   * budget being spent is only one way to fail it. Falling past every remaining
   * anchor is the other, and a first version that only checked the budget still
   * left 255-379 dead frames on five of eight seeds.
   *
   * It was also a scoring defect, and the worse half. camY keeps creeping up at
   * SCROLL_MIN even while falling, so that dead stretch was still paying
   * distance: 267m at the last release became 390m at death. ROUGHLY A THIRD OF
   * THE SCORE WAS EARNED AFTER THE PLAYER COULD NO LONGER ACT. A score that
   * accrues while the game ignores you is not measuring play.
   */
  if (!s.latched && !anyLatchPossible(s)) { s.dead = true; s.cause = "out-of-anchors"; return; }

  if (s.y < s.camY) { s.dead = true; s.cause = "fell-behind"; return; }
  if (s.frame >= LIMITS.maxFrames) { s.dead = true; s.cause = "frame-budget"; }
}
