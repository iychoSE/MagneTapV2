/**
 * Install the tracked git hooks.
 *
 *   usage:  npm run hooks:install
 *
 * Hooks are not part of a repository -- .git/hooks is local, and a clone starts
 * with nothing but the samples. So the hooks live in tools/hooks, where they are
 * versioned and reviewable, and this points git at them:
 *
 *     git config core.hooksPath tools/hooks
 *
 * WHY THAT AND NOT A COPY INTO .git/hooks. A copy is a snapshot. Change the hook
 * here, and every machine that copied the old one keeps running the old one
 * until somebody remembers to reinstall -- which is the same failure the C# port
 * had when it lived outside the repository, in a different costume. Pointing at
 * the tracked directory means `git pull` updates the hook, and there is exactly
 * one copy of it in the world.
 *
 * The trade: core.hooksPath REPLACES .git/hooks wholesale, so any hook you had
 * installed there by hand stops firing. This script says so if it finds one.
 */
import { chmodSync, existsSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

// fileURLToPath, not .pathname -- see the note in verify-tooling.mjs.
const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const hooksDir = resolve(root, "tools/hooks");

// No shell. git is a real executable on every platform this runs on, so an args
// array is exec'd directly -- which sidesteps both quoting and Node's DEP0190
// warning about concatenating args into a shell line.
const git = (...args) => spawnSync("git", args, { cwd: root, encoding: "utf8" });

if (git("rev-parse", "--git-dir").status !== 0) {
  console.error("Not a git repository -- nothing to install hooks into.");
  process.exit(1);
}

const hooks = existsSync(hooksDir) ? readdirSync(hooksDir).filter((f) => !f.startsWith(".")) : [];
if (hooks.length === 0) {
  console.error(`No hooks found in ${hooksDir}. Expected at least pre-push.`);
  process.exit(1);
}

// On POSIX a hook must be executable. git preserves the bit through clones only
// if it is set in the INDEX, which it is -- but a checkout with core.fileMode
// off, or an unzipped archive, can still land without it. Cheap to make sure.
for (const h of hooks) {
  try {
    chmodSync(resolve(hooksDir, h), 0o755);
  } catch {
    // Windows has no exec bit and throws nothing useful here; git for Windows
    // runs hooks through its bundled sh regardless, so this is not fatal.
  }
}

const set = git("config", "core.hooksPath", "tools/hooks");
if (set.status !== 0) {
  console.error("Could not set core.hooksPath:\n" + (set.stderr || "").trim());
  process.exit(1);
}

// If the old .git/hooks had a real hook in it, that hook has just gone silent.
// Better to hear it now than to wonder next month why it stopped running.
const legacyDir = resolve((git("rev-parse", "--absolute-git-dir").stdout || "").trim() || `${root}/.git`, "hooks");
const orphaned = existsSync(legacyDir)
  ? readdirSync(legacyDir).filter((f) => !f.endsWith(".sample"))
  : [];

console.log(`Installed: core.hooksPath -> tools/hooks`);
for (const h of hooks) console.log(`  ${h}`);
console.log("");
console.log("pre-push now runs `npm run verify:ci` and refuses the push if it fails.");
console.log("To bypass, deliberately:  SKIP_LOCAL_CI=1 git push");
console.log("To uninstall:             git config --unset core.hooksPath");

if (orphaned.length > 0) {
  console.log("");
  console.log(`NOTE: ${legacyDir} still contains ${orphaned.join(", ")}.`);
  console.log("      core.hooksPath replaces that directory, so those no longer run.");
  console.log("      Move anything you still want into tools/hooks.");
}
