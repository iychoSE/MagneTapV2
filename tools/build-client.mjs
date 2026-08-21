/**
 * Build the client into ONE self-contained offline HTML file.
 *
 * That artefact is not a convenience -- it is the distribution format the web
 * game portals want, and the reason this project targets them at all. See
 * MILESTONES M5.
 *
 * The bundling is deliberately dumb: the sim's compiled modules are
 * concatenated in dependency order with their import lines dropped and their
 * `export` keywords stripped, which collapses them into one module scope. It is
 * dumb enough to be obviously correct, and it fails loudly (see the duplicate
 * check below) rather than silently shadowing a binding.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "packages/sim/dist");

// Dependency order. determinism and rng first: constants and sim lean on them.
const MODULES = ["determinism.js", "rng.js", "constants.js", "replay.js", "sim.js"];

const declared = new Map();
const parts = [];

for (const m of MODULES) {
  const src = readFileSync(join(dist, m), "utf8");
  const out = [];
  for (const line of src.split("\n")) {
    if (/^\s*import\s.*from\s+".*";\s*$/.test(line)) continue;   // intra-bundle
    if (/^\s*export\s+\*\s+from/.test(line)) continue;
    const stripped = line.replace(/^(\s*)export\s+/, "$1");
    // Catch a collision rather than let one module silently shadow another.
    // TOP LEVEL ONLY -- anchored at column zero. An earlier version matched any
    // indented declaration and reported `const a` inside two different function
    // bodies as a clash, which is not one: those never reach module scope.
    const decl = stripped.match(/^(?:const|let|function|class)\s+([A-Za-z_$][\w$]*)/);
    if (decl) {
      const name = decl[1];
      if (declared.has(name)) {
        console.error(`build:client FAILED -- "${name}" declared in both ${declared.get(name)} and ${m}`);
        process.exit(1);
      }
      declared.set(name, m);
    }
    out.push(stripped);
  }
  parts.push(`// ---- ${m} ${"-".repeat(Math.max(0, 60 - m.length))}\n${out.join("\n")}`);
}

const game = readFileSync(join(root, "apps/client/game.js"), "utf8");
const bundle = `${parts.join("\n\n")}\n\n// ---- game.js ${"-".repeat(52)}\n${game}`;

let html = readFileSync(join(root, "apps/client/index.html"), "utf8");
html = html.replace(
  '<script type="module" src="./bundle.js"></script>',
  `<script type="module">\n${bundle}\n</script>`,
);

mkdirSync(join(root, "dist"), { recursive: true });
const outFile = join(root, "dist/latchline.html");
writeFileSync(outFile, html);

/*
 * A second, body-only variant.
 *
 * Some hosts wrap the page in their own document skeleton and reject a nested
 * <html>/<head>/<body>. Emitting the same bundle without them costs nothing and
 * keeps ONE source of truth -- the alternative is a hand-maintained copy of the
 * game that drifts from the real build, which is exactly how a demo ends up
 * being a different program from the thing that was tested.
 */
const inner = html
  .replace(/^[\s\S]*?<body>/, "")
  .replace(/<\/body>[\s\S]*$/, "")
  .trim();
const headBits = html.match(/<style>[\s\S]*?<\/style>/)[0];
const titleBit = html.match(/<title>[\s\S]*?<\/title>/)[0];
writeFileSync(join(root, "dist/latchline.embed.html"), `${titleBit}\n${headBits}\n${inner}`);

const kb = (Buffer.byteLength(html) / 1024).toFixed(1);
console.log(`build:client ok -- dist/latchline.html + .embed.html, ${kb} KB, ${declared.size} bindings, no external requests`);

// The whole point is that it is self-contained. Assert it.
const external = html.match(/(src|href)\s*=\s*"(?!#)(https?:|\/\/)/g);
if (external) {
  console.error(`build:client FAILED -- ${external.length} external reference(s); the file must be offline-complete`);
  process.exit(1);
}
