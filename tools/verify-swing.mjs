/**
 * Properties of the swing that are not about determinism.
 *
 * These assert what the mechanic IS FOR rather than how it is currently
 * spelled: that a latch preserves the direction you were already travelling,
 * that anchor selection is ordered, that reaching wider genuinely buys speed,
 * and that a spent anchor stays spent. If one of these goes red for a change
 * that is obviously correct, suspect the check before the code -- but each one
 * below is also control-tested, so "obviously correct" has to survive that.
 */
import {
  ANCHOR_BUDGET, ANCHOR_SPACING, LATCH_RANGE, RELATCH_COOLDOWN, SWING_OMEGA,
  anchorAt, anchorsLeft, ballisticStep, createSim, projectRelease, release, step,
} from "../packages/sim/dist/index.js";
import { playWithBot } from "./lib/bot.mjs";

let failures = 0;
const fail = (name, detail) => { console.error(`  FAIL  ${name}\n        ${detail}`); failures++; };
const pass = (name, detail) => console.log(`  ok    ${name}${detail ? `  --  ${detail}` : ""}`);

console.log("verify:swing\n");

// ---------------------------------------------------------------------------
// 1. Anchors are a pure function of (seed, index)
// ---------------------------------------------------------------------------
{
  const a = anchorAt(99, 7), b = anchorAt(99, 7);
  if (a.x !== b.x || a.y !== b.y) fail("anchorAt is pure", `${JSON.stringify(a)} vs ${JSON.stringify(b)}`);
  else pass("anchorAt is pure");

  // Control: the position must actually depend on both arguments, or "pure"
  // would also be satisfied by a constant.
  const bySeed = anchorAt(100, 7).x !== a.x;
  const byIndex = anchorAt(99, 8).x !== a.x;
  if (!bySeed || !byIndex) fail("CONTROL: anchorAt depends on seed and index", `seed changes x: ${bySeed}, index changes x: ${byIndex}`);
  else pass("control: anchorAt depends on both arguments");

  // Bands are evenly pitched -- the property candidateRange() relies on to scan
  // an arithmetic range instead of every anchor ever generated.
  const pitch = anchorAt(99, 8).y - anchorAt(99, 7).y;
  if (Math.abs(pitch - ANCHOR_SPACING) > 1e-12) fail("bands are evenly pitched", `pitch ${pitch} != ${ANCHOR_SPACING}`);
  else pass("bands are evenly pitched", `${pitch} units`);
}

// ---------------------------------------------------------------------------
// 2. A latch preserves the direction you were already travelling
//
// This is the one that decides whether a latch feels like momentum captured or
// like being snapped onto a rail, and it is invisible in a screenshot.
// ---------------------------------------------------------------------------
{
  let checked = 0, wrong = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const s = createSim(seed * 7919);
    for (let i = 0; i < 3000 && !s.dead; i++) {
      const wasLatched = s.latched;
      const vxBefore = s.vx, vyBefore = s.vy;
      const a = s.latched ? null : anchorAtNearest(s);
      step(s);
      if (!wasLatched && s.latched && a) {
        const dx = s.x - a.x, dy = s.y - a.y;
        // Cross product of tether and the velocity we arrived with.
        const cross = dx * vyBefore - dy * vxBefore;
        const expected = cross < 0 ? -1 : 1;
        checked++;
        if (s.spin !== expected) wrong++;
        break;
      }
    }
  }
  function anchorAtNearest(s) {
    // Recompute what tryLatch would pick, from outside the sim.
    const lo = Math.max(0, Math.floor((s.y - LATCH_RANGE - 40) / ANCHOR_SPACING));
    const hi = Math.ceil((s.y + LATCH_RANGE - 40) / ANCHOR_SPACING);
    let best = null, bestD2 = Infinity;
    for (let i = lo; i <= hi; i++) {
      if (s.spent.has(i)) continue;
      const a = anchorAt(s.seed, i);
      if (a.y < s.y - 10) continue;
      const d2 = (s.x - a.x) ** 2 + (s.y - a.y) ** 2;
      if (d2 <= LATCH_RANGE * LATCH_RANGE && d2 < bestD2) { best = a; bestD2 = d2; }
    }
    return best;
  }
  if (checked < 10) fail("latch preserves travel direction", `only ${checked} latches observed across 40 seeds`);
  else if (wrong > 0) fail("latch preserves travel direction", `${wrong}/${checked} latches spun against the arriving velocity`);
  else pass("latch preserves travel direction", `${checked} latches, 0 reversed`);
}

// ---------------------------------------------------------------------------
// 3. Reaching wider buys speed  --  the risk/reward economy, as arithmetic
// ---------------------------------------------------------------------------
{
  const rows = [4, 12, 20, 28, 34].map((r) => ({ r, uPerSec: SWING_OMEGA * r * 120 }));
  let monotonic = true;
  for (let i = 1; i < rows.length; i++) if (rows[i].uPerSec <= rows[i - 1].uPerSec) monotonic = false;
  if (!monotonic) fail("exit speed rises with radius", JSON.stringify(rows));
  else pass("exit speed rises with radius", rows.map((x) => `r${x.r}=${x.uPerSec.toFixed(0)}u/s`).join(" "));

  // The predecessor measured that above ~92 u/s a crossing stops being solvable
  // at all. LATCH_RANGE is what caps this, so the cap has to be checked.
  const top = SWING_OMEGA * LATCH_RANGE * 120;
  if (top > 92) fail("top exit speed stays under the solvability ceiling", `${top.toFixed(1)} u/s > 92 -- shorten SWING_PERIOD_FRAMES or LATCH_RANGE`);
  else pass("top exit speed stays under the solvability ceiling", `${top.toFixed(1)} u/s < 92`);
}

// ---------------------------------------------------------------------------
// 4. A released anchor is spent
// ---------------------------------------------------------------------------
{
  const s = createSim(0xabcdef);
  while (!s.latched && !s.dead) step(s);
  const first = s.anchorIndex;
  if (first < 0) {
    fail("a released anchor is spent", "never latched");
  } else {
    release(s);
    if (!s.spent.has(first)) {
      fail("a released anchor is spent", `index ${first} not recorded`);
    } else {
      // Immediately holding again must not re-grab the same anchor.
      let regrabbed = false;
      for (let i = 0; i < 60 && !s.dead; i++) { step(s); if (s.latched && s.anchorIndex === first) regrabbed = true; }
      if (regrabbed) fail("a released anchor is spent", `re-latched index ${first}`);
      else pass("a released anchor is spent", `index ${first} not re-latchable`);
    }
  }
}

// ---------------------------------------------------------------------------
// 5. Doing nothing is fatal, and it is fatal on time
//
// If holding no input survived, the camera floor would not be doing its job and
// every difficulty question downstream would be meaningless.
// ---------------------------------------------------------------------------
{
  const s = createSim(0x1234);
  let frames = 0;
  while (!s.dead && frames < 36000) { step(s); frames++; }
  if (!s.dead || s.cause !== "fell-behind") fail("idle input dies", `cause=${s.cause} after ${frames} frames`);
  else if (frames > 1200) fail("idle input dies promptly", `survived ${(frames / 120).toFixed(1)}s doing nothing`);
  else pass("idle input dies", `${(frames / 120).toFixed(2)}s, cause=${s.cause}`);
}

// ---------------------------------------------------------------------------
// 9. THE DRAWN TRAJECTORY IS THE REAL ONE
//
// The whole untimed design rests on the player choosing a release point by
// looking at the arc it would produce. If the drawn arc and the flight actually
// taken differ at all, the game is teaching a rule it does not honour -- which
// is worse than drawing nothing, because the player would learn the lie.
//
// So this asserts BIT-IDENTICAL agreement, not closeness. There is no tolerance
// here on purpose: the projection runs the same operations, in the same order,
// on the same numbers, so any difference at all is a real divergence rather
// than accumulated float error.
// ---------------------------------------------------------------------------
{
  // Swing up to a latch, then compare a projection against reality.
  const s = createSim(0x51EED);
  while (!s.dead && !s.latched) step(s);
  for (let i = 0; i < 40; i++) step(s);      // swing a while, so uy is interesting

  if (!s.latched) {
    fail("projection fixture reaches a latch", `dead=${s.dead} cause=${s.cause}`);
  } else {
    const HORIZON = 240;
    const predicted = projectRelease(s, HORIZON);

    // Now actually do it.
    const actual = [];
    release(s);
    for (let i = 0; i < predicted.length; i++) {
      step(s);
      actual.push({ x: s.x, y: s.y, vx: s.vx, vy: s.vy });
      if (s.dead) break;
    }

    let firstDiff = -1;
    const n = Math.min(predicted.length, actual.length);
    for (let i = 0; i < n; i++) {
      const p = predicted[i], a = actual[i];
      if (p.x !== a.x || p.y !== a.y || p.vx !== a.vx || p.vy !== a.vy) { firstDiff = i; break; }
    }

    if (predicted.length === 0) {
      fail("projection returns a flight", "empty");
    } else if (firstDiff >= 0) {
      const p = predicted[firstDiff], a = actual[firstDiff];
      fail("the drawn trajectory IS the flight taken",
        `diverged at frame ${firstDiff} of ${n}: predicted (${p.x},${p.y}) actual (${a.x},${a.y})`);
    } else if (n < 30) {
      fail("the projection covers a useful horizon", `only ${n} frames agreed on`);
    } else {
      pass("the drawn trajectory IS the flight taken", `${n} frames, bit-identical`);
    }

    // Control: a projection that drifts must be caught. Re-run the comparison
    // against a deliberately-wrong integration -- gravity off by one ulp-ish
    // amount -- and confirm the equality above would have gone red.
    {
      const s2 = createSim(0x51EED);
          while (!s2.dead && !s2.latched) step(s2);
      for (let i = 0; i < 40; i++) step(s2);
      const good = projectRelease(s2, 60);

      const bad = [];
      const q = { x: s2.x, y: s2.y, vx: s2.vx, vy: s2.vy };
      for (let i = 0; i < 60; i++) {
        ballisticStep(q);
        q.vy = q.vy - 1e-12;                 // the drift this check exists to catch
        bad.push({ x: q.x, y: q.y, vx: q.vx, vy: q.vy });
      }
      const caught = good.some((g, i) => bad[i] && (g.x !== bad[i].x || g.y !== bad[i].y));
      if (!caught) fail("CONTROL: a drifting projection is detected", "an injected 1e-12 drift compared equal");
      else pass("control: a drifting projection is detected");
    }
  }
}

// ---------------------------------------------------------------------------
// 10. The release angle trades height for lateral travel, and cannot buy both
//
// This is the game's central claim -- recorded in REJECTED.md, arrived at by
// the bot's first strategy failing. If it ever stops being true, the design has
// lost its reason to exist and should find out here rather than in a playtest.
// ---------------------------------------------------------------------------
{
  const s = createSim(0xA11CE);
  while (!s.dead && !s.latched) step(s);

  // Sample release points around one revolution, recording peak height gained
  // and total lateral travel for each.
  const samples = [];
  for (let k = 0; k < 60; k++) {
    const probe = createSim(0xA11CE);
    while (!probe.dead && !probe.latched) step(probe);
    for (let i = 0; i < k * 5; i++) step(probe);
    if (!probe.latched) continue;
    const x0 = probe.x, y0 = probe.y;
    const flight = projectRelease(probe, 300);
    if (flight.length < 5) continue;
    let peak = 0, lateral = 0;
    for (const f of flight) {
      if (f.y - y0 > peak) peak = f.y - y0;
      const d = f.x - x0 < 0 ? x0 - f.x : f.x - x0;
      if (d > lateral) lateral = d;
    }
    samples.push({ peak, lateral });
  }

  if (samples.length < 20) {
    fail("tradeoff sampling produced data", `${samples.length} samples`);
  } else {
    const maxPeak = samples.reduce((a, b) => (b.peak > a.peak ? b : a));
    const maxLat = samples.reduce((a, b) => (b.lateral > a.lateral ? b : a));
    // The release that maximises height must NOT also maximise lateral travel.
    const bothAtOnce = maxPeak === maxLat;
    // And the height-maximising release must be measurably poor laterally.
    const ratio = maxPeak.lateral / maxLat.lateral;
    if (bothAtOnce) {
      fail("height and lateral travel are a genuine tradeoff",
        "the same release point maximises both -- greed has saturated");
    } else if (ratio > 0.7) {
      fail("the tradeoff is steep enough to be a decision",
        `best-height release still gets ${(ratio * 100).toFixed(0)}% of best lateral`);
    } else {
      pass("height and lateral travel are a genuine tradeoff",
        `best-height release reaches only ${(ratio * 100).toFixed(0)}% of best lateral`);
    }
  }
}

// ---------------------------------------------------------------------------
// 11. The anchor budget actually binds
//
// The budget is the run's only bound and its whole economy, so it needs a check
// that would notice if the guard were removed. It nearly did not get one: when
// the budget was first added the guard silently failed to apply, and the suite
// stayed green because the only assertion on latch count was "at least 5".
// A floor cannot detect a missing ceiling.
// ---------------------------------------------------------------------------
{
  // A REAL PLAYER, not a held button. The first version of this check held the
  // input forever across five seeds and its control caught it: holding latches
  // exactly once and then swings in place until the floor arrives, so it never
  // spent a second anchor and the cap was never tested. Same lesson the M0
  // metronome fixture taught -- a check needs a player, not an input pattern.
  let worst = 0;
  let ranOut = 0;
  for (const seed of [209458, 0xA11CE, 0x51EED, 7, 12345]) {
    const { live } = playWithBot(seed);
    if (live.latches > worst) worst = live.latches;
    if (live.latches === ANCHOR_BUDGET) ranOut++;
  }

  if (worst > ANCHOR_BUDGET) {
    fail("the anchor budget binds", `a run reached ${worst} latches with a budget of ${ANCHOR_BUDGET}`);
  } else if (ranOut === 0) {
    // If no run ever spends the budget it is not binding on anything, and the
    // check above would pass with the guard deleted.
    fail("CONTROL: the budget is reachable", `no run of 5 spent all ${ANCHOR_BUDGET} anchors -- the cap is inert`);
  } else {
    pass("the anchor budget binds", `max ${worst}/${ANCHOR_BUDGET}, ${ranOut}/5 seeds spent it fully`);
  }

  // anchorsLeft agrees with the cap, drains over a real run, and floors at zero.
  const fresh = createSim(209458);
  if (anchorsLeft(fresh) !== ANCHOR_BUDGET) {
    fail("anchorsLeft starts at the budget", `${anchorsLeft(fresh)} != ${ANCHOR_BUDGET}`);
  } else {
    const played = createSim(209458);
    const { events } = playWithBot(209458);
    let next = 0;
    while (!played.dead) {
      while (next < events.length && events[next] === played.frame) {
        release(played);
        next++;
      }
      step(played);
    }
    const left = anchorsLeft(played);
    if (left < 0) fail("anchorsLeft floors at zero", `${left}`);
    else if (left === ANCHOR_BUDGET) fail("anchorsLeft actually drains", "still full after a played run");
    else pass("anchorsLeft tracks the budget", `${ANCHOR_BUDGET} -> ${left} over a played run`);
  }
}

// ---------------------------------------------------------------------------
// 12. A release never snaps straight onto another anchor
//
// The game's promise is "let go to fly". When the hook was made to fire by
// itself, a release taken near another anchor re-caught it on the NEXT FRAME --
// measured at a flight length of one. The player swapped anchors and bought
// nothing: no height, no distance, no decision.
//
// TWO THINGS THIS CHECK GOT WRONG FIRST, both caught by control-testing it:
//
//   It compared the shortest flight against RELATCH_COOLDOWN, so setting the
//   cooldown to zero made the check PASS. That is asserting the spelling rather
//   than the property. The bar below is an absolute number: 20 frames is a
//   sixth of a second, which is the floor for something to read as flight at
//   all, and it holds whatever the constant is set to.
//
//   It also counted a release that killed the player as "zero flight". A fatal
//   release is a legitimate outcome and not what this guards -- only a re-catch
//   is. Deaths are now excluded and counted separately.
//
//   And it sampled states where the player had ALREADY died while attached.
//   release() early-returns on a dead sim, so `latched` stayed true and the
//   sample scored as an instant re-catch with zero flight. That is what made it
//   report a failure against a cooldown that was working correctly.
// ---------------------------------------------------------------------------
{
  const READS_AS_FLIGHT = 20;   // frames; a sixth of a second at 120Hz
  let shortest = Infinity;
  let catches = 0;
  let deaths = 0;

  for (const seed of [209458, 0xA11CE, 0x51EED, 7]) {
    for (let k = 4; k < 40; k += 4) {
      const s = createSim(seed);
      while (!s.dead && !s.latched) step(s);
      for (let i = 0; i < k * 6 && !s.dead && s.latched; i++) step(s);
      // MUST test s.dead too. A player who dies while still attached leaves
      // latched === true, release() early-returns on a dead sim, and the sample
      // then reads as an instant re-catch with zero flight -- which is how this
      // check reported "shortest flight 0" against a working cooldown.
      if (!s.latched || s.dead) continue;
      release(s);
      let flew = 0;
      while (!s.dead && !s.latched && flew < 900) { step(s); flew++; }
      if (s.latched) {
        catches++;
        if (flew < shortest) shortest = flew;
      } else {
        deaths++;
      }
    }
  }

  if (catches < 10) {
    fail("CONTROL: enough releases end in a catch to test", `${catches} catches, ${deaths} deaths`);
  } else if (shortest < READS_AS_FLIGHT) {
    fail("a release never snaps straight onto another anchor",
      `shortest flight before re-catching was ${shortest} frames, under ${READS_AS_FLIGHT}`);
  } else {
    pass("a release never snaps straight onto another anchor",
      `${catches} catches, shortest flight ${shortest} frames; ${deaths} fatal releases ignored`);
  }
}

// ---------------------------------------------------------------------------
console.log("");
if (failures > 0) {
  console.error(`verify:swing FAILED -- ${failures} check(s)`);
  process.exit(1);
}
console.log("verify:swing ok");
