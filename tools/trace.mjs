/**
 * Look at a run without a renderer.
 *
 * M0 has no client, so this is the only way to see what the physics does. It
 * prints an ASCII side-view of the track with the flight path on it, plus the
 * numbers, which between them catch most of what a screenshot would.
 *
 *   node tools/trace.mjs                  # reference bot, default seed
 *   node tools/trace.mjs 209458           # a specific seed
 *   node tools/trace.mjs 209458 --events  # print the replay event list too
 *   node tools/trace.mjs --sweep 40       # summary across 40 seeds
 */
import {
  ANCHOR_SPACING, ANCHOR_Y0, CONFIG_VERSION, LATCH_RANGE, SWING_OMEGA,
  anchorAt, createSim, press, release, runReplay, step,
} from "../packages/sim/dist/index.js";
import { playWithBot } from "./lib/bot.mjs";

const args = process.argv.slice(2);
const sweepAt = args.indexOf("--sweep");

if (sweepAt >= 0) {
  const n = Number(args[sweepAt + 1] ?? 40);
  const rows = [];
  for (let i = 1; i <= n; i++) {
    const r = playWithBot(i * 104729);
    rows.push({ seed: i * 104729, latches: r.live.latches, frames: r.live.frames });
  }
  rows.sort((a, b) => a.frames - b.frames);
  const secs = rows.map((r) => r.frames / 120);
  const latches = rows.map((r) => r.latches);
  const at = (arr, q) => arr[Math.min(arr.length - 1, Math.floor(arr.length * q))];
  const mean = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;

  console.log(`reference bot over ${n} seeds\n`);
  console.log(`  run length   p10 ${at(secs, 0.1).toFixed(1)}s   median ${at(secs, 0.5).toFixed(1)}s   p90 ${at(secs, 0.9).toFixed(1)}s   mean ${mean(secs).toFixed(1)}s`);
  console.log(`  latches      min ${Math.min(...latches)}   median ${at([...latches].sort((a, b) => a - b), 0.5)}   max ${Math.max(...latches)}   mean ${mean(latches).toFixed(1)}`);
  console.log(`\n  The brief wants runs of 20-90s. This is the reference bot with a crude`);
  console.log(`  aim heuristic, not a good player, and every constant is an unmeasured`);
  console.log(`  guess -- so read this as a shape, not a verdict. Tuning it is M2's job.`);
  process.exit(0);
}

const seed = Number(args.find((a) => !a.startsWith("--")) ?? 209458);
const recorded = playWithBot(seed);
const replay = { configVersion: CONFIG_VERSION, seed, events: recorded.events };
const result = runReplay(replay);

// ---------------------------------------------------------------------------
// Re-walk the run, sampling the path.
// ---------------------------------------------------------------------------
const s = createSim(seed);
let next = 0;
const path = [];
while (!s.dead) {
  while (next < replay.events.length && replay.events[next] === s.frame) {
    if ((next & 1) === 0) press(s); else release(s);
    next++;
  }
  step(s);
  path.push({ x: s.x, y: s.y, latched: s.latched, camY: s.camY });
}

const maxY = Math.max(...path.map((p) => p.y));
const ROWS = 46;
const COLS = 76;
const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(" "));

const col = (x) => Math.max(0, Math.min(COLS - 1, Math.round((x / 100) * (COLS - 1))));
const row = (y) => Math.max(0, Math.min(ROWS - 1, ROWS - 1 - Math.round((y / maxY) * (ROWS - 1))));

// Anchors first, so the path draws over them.
for (let i = 0; ANCHOR_Y0 + i * ANCHOR_SPACING <= maxY + LATCH_RANGE; i++) {
  const a = anchorAt(seed, i);
  grid[row(a.y)][col(a.x)] = "O";
}
for (const p of path) grid[row(p.y)][col(p.x)] = p.latched ? "+" : ".";

console.log(`seed ${seed}   ${result.frames} frames (${(result.frames / 120).toFixed(1)}s)   ` +
            `${result.latches} latches   distance ${result.distance.toFixed(0)}   score ${result.score}   ${result.cause}\n`);
console.log(`  O anchor    + swinging    . airborne        (${maxY.toFixed(0)} units tall, 100 wide)\n`);
for (const r of grid) console.log("  |" + r.join("") + "|");
console.log("  +" + "-".repeat(COLS) + "+\n");

// ---------------------------------------------------------------------------
// Per-swing detail. The release angle is the thing to look at: it is where the
// height/lateral tradeoff actually gets decided.
// ---------------------------------------------------------------------------
const s2 = createSim(seed);
let n2 = 0, held = null, swingNo = 0;
console.log("  swing   frame   r      exit u/s   direction");
while (!s2.dead) {
  while (n2 < replay.events.length && replay.events[n2] === s2.frame) {
    if ((n2 & 1) === 0) press(s2);
    else {
      if (s2.latched) {
        const speed = SWING_OMEGA * s2.r;
        const vx = s2.spin * -s2.uy * speed;
        const vy = s2.spin * s2.ux * speed;
        // Angle above horizontal, for reading only -- this file is a tool.
        const deg = (Math.atan2(vy, Math.abs(vx)) * 180) / Math.PI;
        held = { frame: s2.frame, r: s2.r, speed: speed * 120, deg };
      }
      release(s2);
      if (held) {
        console.log(`  ${String(++swingNo).padStart(5)}   ${String(held.frame).padStart(5)}   ` +
                    `${held.r.toFixed(1).padStart(4)}   ${held.speed.toFixed(1).padStart(6)}     ${held.deg >= 0 ? "+" : ""}${held.deg.toFixed(0)}deg`);
        held = null;
      }
    }
    n2++;
  }
  step(s2);
}

if (args.includes("--events")) {
  console.log(`\n  replay events (${replay.events.length}):\n  ${JSON.stringify(replay.events)}`);
}
