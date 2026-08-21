import { CONFIG_VERSION, LIMITS } from "./constants.js";
import { hashString } from "./rng.js";
import { createSim, distance, release, scoreOf, step, type DeathCause } from "./sim.js";

/**
 * A replay is the frames the player LET GO on. Nothing else.
 *
 * That is the entire input space of the game, so a run compresses to a handful
 * of integers -- at most one per anchor in the budget. The server re-runs them
 * against the same deterministic simulation and derives the score itself; the
 * client's claimed score is only ever a cross-check.
 *
 * `events` is STRICTLY ASCENDING. It used to alternate press and release, until
 * the hook was made to fire by itself: a press the player cannot influence is
 * fully determined, so carrying it here would mean the verified format admitted
 * inputs the game does not offer. Releases alone make that unrepresentable
 * rather than merely rejected, which is the same principle the single
 * alternating array was chosen for in the first place.
 *
 * A release on a frame where the player is not latched is inert, not invalid.
 * It cannot help -- the hook is already off -- so it needs no rejection rule.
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
  if (r.events.length > LIMITS.maxEvents) return "too-many-events";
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
      release(s);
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
