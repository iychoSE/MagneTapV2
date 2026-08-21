import { CONFIG_VERSION, LIMITS } from "./constants.js";
import { hashString } from "./rng.js";
import { createSim, distance, press, release, scoreOf, step, type DeathCause } from "./sim.js";

/**
 * A replay is just the frames on which the button changed state.
 *
 * That is the entire input space of the game -- one button -- so a full run
 * compresses to a few hundred integers. The server re-runs it against the same
 * deterministic simulation and derives the score itself; the client's claimed
 * score is only ever a cross-check.
 *
 * `events` is a STRICTLY ASCENDING flat array: even indices are presses, odd
 * indices are releases. Two parallel arrays would let a client submit a press
 * list and a release list of different lengths, which is a shape you then have
 * to validate anyway -- one alternating array makes the invalid case
 * unrepresentable rather than rejected.
 *
 * A trailing press with no release is legal: it means the run ended while the
 * player was still holding.
 */
export interface Replay {
  configVersion: number;
  seed: number;
  events: number[];
}

export interface RunResult {
  distance: number;
  score: number;
  frames: number;
  latches: number;
  cause: DeathCause;
  survivedToEnd: boolean;
}

export type ReplayError =
  | "config-mismatch"
  | "too-many-events"
  | "events-not-increasing"
  | "event-out-of-range";

export function validateShape(r: Replay): ReplayError | null {
  if (r.configVersion !== CONFIG_VERSION) return "config-mismatch";
  if (r.events.length > LIMITS.maxEvents * 2) return "too-many-events";
  let prev = -1;
  for (const f of r.events) {
    if (!Number.isInteger(f) || f < 0) return "event-out-of-range";
    if (f > LIMITS.maxFrames) return "event-out-of-range";
    if (f <= prev) return "events-not-increasing";
    prev = f;
  }
  return null;
}

/**
 * Re-run a replay to its natural end (death or the frame budget).
 * Pure and deterministic: same input, same output, on any engine.
 */
export function runReplay(r: Replay): RunResult {
  const s = createSim(r.seed);
  let next = 0;

  while (!s.dead) {
    // Apply every event scheduled for this frame before stepping it. Events are
    // strictly ascending so at most one can land on a given frame, but the loop
    // is written to drain rather than to assume.
    while (next < r.events.length && r.events[next] === s.frame) {
      if ((next & 1) === 0) press(s); else release(s);
      next++;
    }
    step(s);
  }

  return {
    distance: distance(s),
    score: scoreOf(s),
    frames: s.frame,
    latches: s.latches,
    cause: s.cause,
    survivedToEnd: s.cause === "frame-budget",
  };
}

/** Stable identity for a submitted run, for de-duplication. */
export function replayHash(r: Replay): number {
  return hashString(`${r.configVersion}:${r.seed}:${r.events.join(",")}`);
}
