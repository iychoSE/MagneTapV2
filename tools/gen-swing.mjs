/**
 * Prints the swing rotation constants for a given period.
 *
 * WHY THIS EXISTS AS A SCRIPT. constants.ts must carry these as decimal
 * LITERALS -- computing them with Math.cos at module load would put an
 * implementation-defined function into the deterministic path even though it
 * runs once. So the computation happens here, offline, and the output is
 * pasted. This script is the only place Math.cos is allowed to touch the swing.
 *
 *   usage:  node tools/gen-swing.mjs [periodFrames]
 */
const FPS = 120;
const period = Number(process.argv[2] ?? 300);

if (!Number.isInteger(period) || period <= 0) {
  console.error(`period must be a positive integer number of frames, got ${process.argv[2]}`);
  process.exit(1);
}

const theta = (2 * Math.PI) / period;

console.log(`// theta = 2*pi/${period} = ${theta} rad/frame  (${period / FPS}s per revolution)`);
console.log(`export const SWING_PERIOD_FRAMES = ${period};`);
console.log(`export const SWING_COS = ${Math.cos(theta)};`);
console.log(`export const SWING_SIN = ${Math.sin(theta)};`);
console.log(`export const SWING_OMEGA = ${theta};`);
console.log("");
console.log("// exit speed = SWING_OMEGA * r");
for (const r of [4, 12, 20, 28, 34]) {
  const perFrame = theta * r;
  console.log(`//   r=${String(r).padStart(2)}  ${perFrame.toFixed(6)} u/frame  =  ${(perFrame * FPS).toFixed(1)} u/s`);
}
console.log("");
console.log("// The predecessor measured that above ~92 u/s a crossing stops being");
console.log("// solvable at all. If the top row above is past that, the period is too short.");
