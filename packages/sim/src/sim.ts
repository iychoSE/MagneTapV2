/**
 * The simulation. One button, press and release.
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
  ANCHOR_SPACING, ANCHOR_X_MAX, ANCHOR_X_MIN, ANCHOR_Y0,
  CAM_FOLLOW, GRAVITY, LATCH_BEHIND, LATCH_RANGE, LIMITS,
  MIN_LATCH_RADIUS, SCORE_DISTANCE_WEIGHT, SCROLL_MIN,
  START_VX, START_VY, START_X, START_Y,
  SWING_COS, SWING_OMEGA, SWING_SIN,
  TRACK_MAX, TRACK_MIN,
} from "./constants.js";
import { sqrt } from "./determinism.js";
import { mulberry32 } from "./rng.js";

export type DeathCause = "none" | "fell-behind" | "frame-budget";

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

  /** Input state. A press that finds nothing keeps holding and latches later. */
  held: boolean;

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
    held: false,
    latched: false, anchorIndex: -1, r: 0, ux: 0, uy: 0, spin: 1,
    spent: new Set<number>(),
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
 *
 * NEAREST WINS; TIES BREAK BY ASCENDING INDEX. The tie-break is not decoration:
 * a tie resolved by iteration order is a replay divergence that shows up in one
 * run in a thousand, on someone else's machine, and cannot be reproduced.
 */
function tryLatch(s: SimState): void {
  const { lo, hi } = candidateRange(s.y);
  let bestIndex = -1;
  let bestD2 = 0;
  let bestDx = 0;
  let bestDy = 0;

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
      bestIndex = i; bestD2 = d2; bestDx = dx; bestDy = dy;
    }
  }

  if (bestIndex < 0) return;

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

/** Press: start holding. The latch itself happens in step(), so holding through
 *  an approach attaches the moment an anchor comes into range. */
export function press(s: SimState): void {
  if (s.dead) return;
  s.held = true;
}

/** Release: let go. The tangential velocity is already live in vx/vy. */
export function release(s: SimState): void {
  if (s.dead) return;
  s.held = false;
  if (s.latched) {
    s.spent.add(s.anchorIndex);
    s.latched = false;
    s.anchorIndex = -1;
  }
}

/** Advance exactly one 1/120 step. */
export function step(s: SimState): void {
  if (s.dead) return;

  if (s.held && !s.latched) tryLatch(s);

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
    s.vy = s.vy - GRAVITY;
    s.x = s.x + s.vx;
    s.y = s.y + s.vy;

    // Side walls stop you without killing you. Being killed by the edge of the
    // world is not a decision the player made.
    if (s.x < TRACK_MIN) { s.x = TRACK_MIN; if (s.vx < 0) s.vx = 0; }
    if (s.x > TRACK_MAX) { s.x = TRACK_MAX; if (s.vx > 0) s.vx = 0; }
  }

  // The bottom edge rises at least SCROLL_MIN, and tracks a climbing player.
  // Monotonic by construction: it is never assigned anything below its own
  // previous value plus the floor.
  const target = s.y - CAM_FOLLOW;
  const floor = s.camY + SCROLL_MIN;
  s.camY = target > floor ? target : floor;

  s.frame = s.frame + 1;

  if (s.y < s.camY) { s.dead = true; s.cause = "fell-behind"; return; }
  if (s.frame >= LIMITS.maxFrames) { s.dead = true; s.cause = "frame-budget"; }
}
