/**
 * Deterministic math.
 *
 * The server re-runs every submitted replay to verify the score. That only
 * works if client and server compute bit-identical results, so the simulation
 * may use ONLY operations IEEE-754 defines exactly: + - * / and sqrt.
 *
 * Math.pow, Math.hypot, Math.sin and friends are implementation-defined -- V8,
 * JavaScriptCore and Hermes may each return a different last bit. One bit of
 * drift compounds over 5000 frames into a different run. Never use them here.
 * (Rendering may use whatever it likes; only this package must stay exact.)
 */

/** Exact: sqrt is correctly rounded per IEEE-754. */
export const sqrt = Math.sqrt;

/** x^1.5, as x * sqrt(x). Replaces Math.pow(x, 1.5). */
export function pow1_5(x: number): number {
  return x * sqrt(x);
}

/** x^0.75, as sqrt(x * sqrt(x)). Replaces Math.pow(x, 0.75). */
export function pow0_75(x: number): number {
  return sqrt(x * sqrt(x));
}

/** Length of a 2-vector without Math.hypot (which is not exactly specified). */
export function len2(dx: number, dy: number): number {
  return sqrt(dx * dx + dy * dy);
}

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function sign(v: number): number {
  return v < 0 ? -1 : v > 0 ? 1 : 0;
}
