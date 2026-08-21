/**
 * The M0 gate.
 *
 * Two properties, and the second one is the whole reason M0 exists as a
 * milestone rather than a morning:
 *
 *   1. The same input produces byte-identical output.
 *   2. The tether's unit vector does not drift in magnitude over a long run.
 *
 * (2) is subtle and expensive to find late. Repeated multiplication by a fixed
 * rotation matrix accumulates magnitude error; over one swing it is invisible,
 * over a long run it is not, and it is exactly the kind of drift that diverges
 * a replay only sometimes -- on someone else's machine, unreproducibly.
 *
 * BOTH CHECKS ARE CONTROL-TESTED. A check that has never been seen to fail has
 * never been shown to work, so each one is also run against a deliberately
 * broken variant, and this script fails if the broken variant PASSES.
 */
import { createHash } from "node:crypto";
import {
  CONFIG_VERSION, SWING_COS, SWING_OMEGA, SWING_SIN,
  createSim, press, release, runReplay, step,
} from "../packages/sim/dist/index.js";
import { playWithBot, trace } from "./lib/bot.mjs";

let failures = 0;
const fail = (name, detail) => { console.error(`  FAIL  ${name}\n        ${detail}`); failures++; };
const pass = (name, detail) => console.log(`  ok    ${name}${detail ? `  --  ${detail}` : ""}`);

// ---------------------------------------------------------------------------
// The fixture: a recording of the reference bot actually playing.
//
// The first version of this was a metronome -- press every 190 frames, release
// 95 later -- and it latched exactly ONCE in a 2.7-second run, so it exercised
// almost none of the swing path it existed to test. A recorded bot run is both
// realistic and still a fixed array of integers, which is what a replay is.
// ---------------------------------------------------------------------------
const SEED = 209458;   // a seed the reference bot plays richly: ~21 latches over ~22s
const RECORDED = playWithBot(SEED);
const REPLAY = { configVersion: CONFIG_VERSION, seed: SEED, events: RECORDED.events };

const sha = (s) => createHash("sha256").update(s).digest("hex");

console.log("verify:determinism\n");

// ---------------------------------------------------------------------------
// 1. Repeatability
// ---------------------------------------------------------------------------
const t1 = trace(REPLAY);
const t2 = trace(REPLAY);
const h1 = sha(t1);

if (t1 !== t2) {
  let at = 0;
  const a = t1.split("\n"), b = t2.split("\n");
  while (at < a.length && a[at] === b[at]) at++;
  fail("same input, same trace", `diverged at line ${at}:\n        ${a[at]}\n        ${b[at]}`);
} else {
  pass("same input, same trace", `${t1.split("\n").length} frames, sha256 ${h1.slice(0, 16)}`);
}

// Control: a different seed must produce a different trace, or the check above
// would pass on a simulation that ignores its input entirely.
const hOther = sha(trace({ ...REPLAY, seed: SEED + 1 }));
if (hOther === h1) fail("CONTROL: a different seed changes the trace", "identical hash -- the check above is vacuous");
else pass("control: a different seed changes the trace");

// ---------------------------------------------------------------------------
// 2. The public replay path agrees with the raw stepping above
// ---------------------------------------------------------------------------
const r1 = runReplay(REPLAY);
const r2 = runReplay(REPLAY);
if (JSON.stringify(r1) !== JSON.stringify(r2)) {
  fail("runReplay is repeatable", `${JSON.stringify(r1)} vs ${JSON.stringify(r2)}`);
} else {
  pass("runReplay is repeatable", `${r1.frames} frames, ${r1.latches} latches, score ${r1.score}, ${r1.cause}`);
}

if (r1.latches < 5) {
  fail("the fixture actually swings", `only ${r1.latches} latches -- the swing path is barely exercised`);
} else {
  pass("the fixture actually swings", `${r1.latches} latches over ${(r1.frames / 120).toFixed(1)}s`);
}

// ---------------------------------------------------------------------------
// 2b. THE CLIENT/SERVER CONTRACT, in one assertion.
//
// The bot played live, and its presses were recorded. Replaying that recording
// must reproduce the live run exactly. This is precisely what the server does
// with a submitted run, so if it ever fails, replay verification is broken and
// every leaderboard entry is unverifiable.
// ---------------------------------------------------------------------------
if (r1.frames !== RECORDED.live.frames || r1.latches !== RECORDED.live.latches || r1.cause !== RECORDED.live.cause) {
  fail("replaying a recording reproduces the live run",
    `live ${RECORDED.live.frames}f/${RECORDED.live.latches}L/${RECORDED.live.cause} vs replay ${r1.frames}f/${r1.latches}L/${r1.cause}`);
} else {
  pass("replaying a recording reproduces the live run", `${r1.frames} frames, ${r1.latches} latches, ${RECORDED.events.length} events`);
}

// ---------------------------------------------------------------------------
// 3. Tether magnitude does not drift  --  THE ONE THAT MATTERS
// ---------------------------------------------------------------------------
/**
 * Rotate a unit vector `frames` times, exactly as sim.ts does.
 * `renormalise: false` is the deliberately broken variant.
 */
function rotate(frames, renormalise) {
  let ux = 1, uy = 0;
  let worst = 0;
  for (let i = 0; i < frames; i++) {
    const nx = ux * SWING_COS - uy * SWING_SIN;
    const ny = ux * SWING_SIN + uy * SWING_COS;
    if (renormalise) {
      const len = Math.sqrt(nx * nx + ny * ny);
      ux = nx / len; uy = ny / len;
    } else {
      ux = nx; uy = ny;
    }
    const err = Math.abs(Math.sqrt(ux * ux + uy * uy) - 1);
    if (err > worst) worst = err;
  }
  return worst;
}

// 90 seconds at 120 Hz, held throughout: 36 full revolutions.
const LONG = 90 * 120;
/*
 * TOLERANCE, AND AN HONEST NOTE ON WHAT THE CONTROL ACTUALLY SHOWS.
 *
 * Measured here: renormalised, worst |u|-1 over 90s is ~1e-16. Without
 * renormalisation it reaches ~1.4e-13 -- about a thousand times worse, and the
 * gap is what makes this check meaningful. But 1.4e-13 is still tiny, so the
 * honest claim is NOT "the run visibly diverges without this". It is that the
 * error compounds with run length while the fix costs one sqrt and two divides
 * per frame. Cheap insurance against an error that grows, not a demonstrated
 * catastrophe -- and the first tolerance tried (1e-12) sat ABOVE the control's
 * drift, so the check passed on the broken variant and proved nothing.
 */
const TOL = 1e-14;

const drifted = rotate(LONG, true);
if (drifted > TOL) {
  fail("tether magnitude holds over 90s", `worst |u|-1 = ${drifted.toExponential(3)} > ${TOL.toExponential(0)}`);
} else {
  pass("tether magnitude holds over 90s", `worst |u|-1 = ${drifted.toExponential(3)} over ${LONG} frames`);
}

// Control: with renormalisation removed the same loop must exceed the
// tolerance. If it does not, the tolerance is too loose to detect anything and
// the check above is decoration.
const undrifted = rotate(LONG, false);
if (undrifted <= TOL) {
  fail("CONTROL: removing renormalisation drifts", `worst |u|-1 = ${undrifted.toExponential(3)} <= ${TOL.toExponential(0)} -- the tolerance cannot detect the bug it exists for`);
} else {
  pass("control: removing renormalisation drifts", `worst |u|-1 = ${undrifted.toExponential(3)}, ${(undrifted / Math.max(drifted, Number.MIN_VALUE)).toExponential(1)}x the renormalised case`);
}

// ---------------------------------------------------------------------------
// 4. The live simulation stays on its circle
// ---------------------------------------------------------------------------
{
  const s = createSim(SEED);
  let worst = 0, swung = 0;
  press(s);
  for (let i = 0; i < 4000 && !s.dead; i++) {
    step(s);
    if (s.latched) {
      const err = Math.abs(Math.sqrt(s.ux * s.ux + s.uy * s.uy) - 1);
      if (err > worst) worst = err;
      swung++;
    }
  }
  if (swung < 100) fail("a held press actually latches and swings", `only ${swung} swung frames`);
  else if (worst > TOL) fail("live |u| stays 1 while swinging", `worst ${worst.toExponential(3)}`);
  else pass("live |u| stays 1 while swinging", `${swung} swung frames, worst |u|-1 = ${worst.toExponential(3)}`);
}

// ---------------------------------------------------------------------------
// 5. Exit speed is exactly omega * r
// ---------------------------------------------------------------------------
{
  const s = createSim(SEED);
  press(s);
  while (!s.latched && !s.dead) step(s);
  for (let i = 0; i < 40; i++) step(s);
  const r = s.r;
  const speedBefore = Math.sqrt(s.vx * s.vx + s.vy * s.vy);
  release(s);
  const expected = SWING_OMEGA * r;
  const err = Math.abs(speedBefore - expected);
  if (err > 1e-12) fail("exit speed is omega*r", `|${speedBefore} - ${expected}| = ${err.toExponential(3)}`);
  else pass("exit speed is omega*r", `r=${r.toFixed(3)} -> ${(expected * 120).toFixed(1)} u/s`);
}

// ---------------------------------------------------------------------------
console.log("");
if (failures > 0) {
  console.error(`verify:determinism FAILED -- ${failures} check(s)`);
  process.exit(1);
}
console.log(`verify:determinism ok`);
console.log(`  golden trace sha256: ${h1}`);
console.log(`  Compare that hash across Node versions and CI runners. A difference`);
console.log(`  there is the cross-engine divergence this whole architecture exists`);
console.log(`  to prevent, and it will not show up in a single-machine run.`);
