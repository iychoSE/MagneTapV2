/**
 * The simulation may use only + - * / and sqrt.
 *
 * Those are the operations IEEE-754 requires to be correctly rounded on every
 * platform. Math.pow, Math.hypot, Math.sin, Math.cos and Math.atan2 are
 * implementation-defined -- different engines may return a different last bit,
 * and one bit compounds over thousands of frames into a different run, which
 * means a server replay disagrees with the client that produced it.
 *
 * This check greps the sim sources. It is deliberately dumb: a clever check
 * that understood scope could be argued with, and this one cannot.
 *
 * FAILING IS THE POINT. There is no "sources missing, so skip" path -- a check
 * that did not run must never be reported as a check that passed.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const simSrc = join(root, "packages", "sim", "src");

/** Identifier -> why it is banned and what to use instead. */
const BANNED = {
  "Math.pow": "not correctly rounded; use x*x, or pow1_5/pow0_75 from determinism.ts",
  "Math.hypot": "not exactly specified; use len2 from determinism.ts",
  "Math.sin": "implementation-defined; rotation constants must be decimal literals",
  "Math.cos": "implementation-defined; rotation constants must be decimal literals",
  "Math.tan": "implementation-defined",
  "Math.atan": "implementation-defined",
  "Math.atan2": "implementation-defined; take a cross product instead",
  "Math.asin": "implementation-defined",
  "Math.acos": "implementation-defined",
  "Math.exp": "implementation-defined",
  "Math.log": "implementation-defined",
  "Math.cbrt": "implementation-defined",
  "Math.random": "non-deterministic; use the seeded RNG",
  "Date.now": "wall-clock time; a decay 'after ~5 seconds' is 600 frames",
  "performance.now": "wall-clock time",
  "new Date": "wall-clock time",
};

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (name.endsWith(".ts")) out.push(p);
  }
  return out;
}

let files;
try {
  files = walk(simSrc);
} catch (err) {
  console.error(`verify:maths could not read ${simSrc}`);
  console.error(String(err));
  process.exit(1);
}

if (files.length === 0) {
  console.error(`verify:maths found no sources under ${simSrc} -- refusing to pass vacuously.`);
  process.exit(1);
}

/**
 * Strip comments, tracking block comments ACROSS lines.
 *
 * This matters more than it looks: the comments in determinism.ts are where the
 * ban is explained, so they name every banned identifier. A naive per-line
 * stripper flags its own documentation -- which is exactly what the first
 * version of this check did, reporting three failures in a file that contains
 * no banned calls at all.
 */
function stripComments(src) {
  const out = [];
  let inBlock = false;
  for (const line of src.split("\n")) {
    let code = "";
    for (let i = 0; i < line.length; i++) {
      if (inBlock) {
        if (line[i] === "*" && line[i + 1] === "/") { inBlock = false; i++; }
      } else if (line[i] === "/" && line[i + 1] === "*") {
        inBlock = true; i++;
      } else if (line[i] === "/" && line[i + 1] === "/") {
        break;
      } else {
        code += line[i];
      }
    }
    out.push(code);
  }
  return out;
}

let failures = 0;
for (const file of files) {
  const lines = readFileSync(file, "utf8").split("\n");
  const code_lines = stripComments(readFileSync(file, "utf8"));
  code_lines.forEach((code, i) => {
    const line = lines[i] ?? "";
    for (const [ident, why] of Object.entries(BANNED)) {
      if (code.includes(ident)) {
        console.error(`  ${file.slice(root.length)}:${i + 1}  ${ident}  -- ${why}`);
        console.error(`      ${line.trim()}`);
        failures++;
      }
    }
  });
}

const rel = simSrc.slice(root.length);
if (failures > 0) {
  console.error(`\nverify:maths FAILED -- ${failures} banned call(s) in ${rel}`);
  process.exit(1);
}
console.log(`verify:maths ok -- ${files.length} file(s) in ${rel}, ${Object.keys(BANNED).length} identifiers checked, 0 found`);
