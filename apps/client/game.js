/**
 * The client. Renders the simulation and collects untimed decisions.
 *
 * THIS FILE IS NOT THE SIMULATION and may use whatever maths it likes --
 * Math.atan2, Math.sin, anything. Nothing here can invalidate a replay. That
 * separation is why game feel is free in this architecture.
 *
 * ---------------------------------------------------------------------------
 * THE INPUT MODEL, AND WHY IT IS SHAPED LIKE THIS
 *
 * The player never races a clock. Both decisions in a run have the same shape:
 *
 *   SCRUB A FUTURE FRAME, SEE THE CONSEQUENCE, COMMIT.
 *
 * Airborne, they scrub along the fall to choose WHEN to throw the hook -- which
 * decides which anchor catches. Latched, they scrub around the arc to choose
 * WHEN to let go -- which decides the exit trajectory, and therefore how much
 * height they trade for distance.
 *
 * The player puts a thumb where they want to BE, which is direct manipulation
 * rather than an abstract control, and works identically in both phases.
 *
 * And it needs no simulation change at all: what is being chosen is an integer
 * frame, which is precisely what a replay already stores. The sim cannot tell a
 * frame picked in 80ms from one picked after thirty seconds of thought.
 *
 * STATE IS RECOMPUTED FROM FRAME ZERO, never mutated for a preview. A run is a
 * pure function of (seed, events), so re-simulating is both trivially cheap at
 * these lengths and impossible to get subtly wrong -- there is no clone to keep
 * in sync and no rollback to leak.
 * ---------------------------------------------------------------------------
 */

const LOOKAHEAD = 420;      // frames of future offered to the scrubber
const FLIGHT_DRAW = 320;    // frames of exit trajectory drawn

// --- world <-> screen -------------------------------------------------------
let W = 0, H = 0, DPR = 1;
const canvas = document.getElementById("c");
const ctx = canvas.getContext("2d", { alpha: false });

/** Units of world per screen pixel. The track is TRACK_MIN..TRACK_MAX wide. */
let scale = 1;
let camBottom = 0;

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 3);
  W = canvas.clientWidth;
  H = canvas.clientHeight;
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  scale = W / (TRACK_MAX - TRACK_MIN);
}

const sx = (wx) => (wx - TRACK_MIN) * scale;
const sy = (wy) => H - (wy - camBottom) * scale;

// --- run state --------------------------------------------------------------
let seed = 209458;
let events = [];       // committed press/release frames, strictly ascending
let attempt = 1;
let best = 0;
let sim = null;        // authoritative state, rebuilt from events
let phase = "aim";     // "aim" | "playing" | "over"
let futures = [];      // scrubbable future samples for the current decision
let picked = -1;       // index into futures
let flight = [];       // drawn consequence of the picked frame
let caught = null;     // anchor that a picked press would catch

/** Rebuild the authoritative state from (seed, events). The only source of truth. */
function rebuild(untilFrame = Infinity) {
  const s = createSim(seed);
  let next = 0;
  while (!s.dead && s.frame < untilFrame) {
    while (next < events.length && events[next] === s.frame) {
      if ((next & 1) === 0) press(s); else release(s);
      next++;
    }
    if (next >= events.length && s.frame >= untilFrame) break;
    step(s);
  }
  return s;
}

/** Advance the authoritative state to the next decision point. */
function advanceToDecision() {
  const s = createSim(seed);
  let next = 0;
  while (!s.dead) {
    while (next < events.length && events[next] === s.frame) {
      if ((next & 1) === 0) press(s); else release(s);
      next++;
    }
    if (next >= events.length) {
      // All committed input consumed. Stop at the state the player decides from.
      const wantLatched = (events.length & 1) === 1;
      if (wantLatched && s.latched) break;   // on the arc: choose a release
      if (!wantLatched) break;               // airborne: choose a catch
    }
    step(s);
  }
  return s;
}

/**
 * Build the scrubbable futures for whatever decision is in front of the player.
 *
 * Airborne  -> the fall, and for each sampled frame whether throwing the hook
 *              there would catch anything (and what).
 * Latched   -> the arc, each sample carrying the exit trajectory it would give.
 */
function buildFutures() {
  futures = [];
  picked = -1;
  flight = [];
  caught = null;
  if (!sim || sim.dead) return;

  const latched = sim.latched;

  if (latched) {
    // Walk the arc, holding. Every frame is a candidate release, and each one
    // gives a different exit trajectory -- this is the game's real decision.
    const s = rebuildFrom(sim.frame);
    for (let i = 0; i < LOOKAHEAD; i++) {
      step(s);
      if (s.dead || !s.latched) break;
      futures.push({ frame: s.frame, x: s.x, y: s.y, tx: s.x, ty: s.y, anchorIndex: -1 });
    }
    if (futures.length) select(Math.min(60, futures.length - 1));
  } else {
    /*
     * Walk the fall and offer ONE CHOICE PER CATCHABLE ANCHOR.
     *
     * The first version offered every frame, which was wrong twice over. It let
     * the player commit a throw that catches nothing and silently wastes the
     * run -- found by verify:browser, which could not reach the arc at all. And
     * it was offering a distinction that does not exist: holding latches at the
     * first opportunity, so pressing early or late gives the SAME anchor unless
     * you wait past one. The press frame barely matters; which anchor you take
     * is the whole choice.
     *
     * So the futures are the distinct outcomes, and the thumb target is the
     * anchor itself. That is "tap the anchor you want", which is what BRIEF
     * specified before the implementation went looking for something cleverer.
     */
    const s = rebuildFrom(sim.frame);
    const seen = new Set();
    for (let i = 0; i < LOOKAHEAD; i++) {
      /*
       * STEP FIRST. Replay events must be strictly ascending, so the earliest
       * legal press is the frame AFTER the release that put us here. Testing
       * before stepping offered a candidate on the release frame itself, which
       * commit() then refused -- the run stalled at 51m with the player unable
       * to throw again and no error anywhere. Silent, and only visible because
       * the browser check walks a whole run rather than one decision.
       */
      step(s);
      if (s.dead) break;
      const idx = latchTargetAt(s);
      if (idx >= 0 && !seen.has(idx)) {
        seen.add(idx);
        const a = anchorAt(seed, idx);
        futures.push({ frame: s.frame, x: s.x, y: s.y, tx: a.x, ty: a.y, anchorIndex: idx });
      }
    }
    if (futures.length) select(0);
  }
}

/** A fresh state identical to the authoritative one at `frame`. */
function rebuildFrom(frame) {
  const s = createSim(seed);
  let next = 0;
  while (s.frame < frame && !s.dead) {
    while (next < events.length && events[next] === s.frame) {
      if ((next & 1) === 0) press(s); else release(s);
      next++;
    }
    step(s);
  }
  // Apply any event landing exactly on `frame`.
  while (next < events.length && events[next] === s.frame) {
    if ((next & 1) === 0) press(s); else release(s);
    next++;
  }
  return s;
}

/** Choose a future sample and compute what committing it would do. */
function select(i) {
  if (i < 0 || i >= futures.length) return;
  picked = i;
  const f = futures[i];
  flight = [];
  caught = null;

  if (sim.latched) {
    // Release at f.frame: replay to there, release, and project.
    const s = rebuildFrom(f.frame);
    if (s.latched) {
      release(s);
      flight = projectRelease(s, FLIGHT_DRAW).map((p) => ({ x: p.x, y: p.y }));
    }
  } else {
    // The anchor this throw takes. Known from the sim's own selection rule
    // rather than probed, so it cannot disagree with what actually happens.
    caught = anchorAt(seed, f.anchorIndex);
  }
}

/** Commit the picked frame. */
function commit() {
  if (picked < 0 || !futures.length) return;
  const f = futures[picked];
  if (f.frame <= (events.length ? events[events.length - 1] : -1)) return;
  events.push(f.frame);
  sim = advanceToDecision();
  if (sim.dead) endRun(); else buildFutures();
}

function endRun() {
  phase = "over";
  const d = Math.floor(distance(sim));
  if (d > best) best = d;
  showOver(d);
}

function newAttempt() {
  events = [];
  attempt++;
  phase = "aim";
  sim = advanceToDecision();
  document.getElementById("over").hidden = true;
  buildFutures();
}

// --- input ------------------------------------------------------------------
// Whole screen, one thumb. Nothing here is timed, so a slow drag costs nothing.
let dragging = false;

function nearestFuture(px, py) {
  let bestI = -1, bestD = Infinity;
  for (let i = 0; i < futures.length; i++) {
    const dx = sx(futures[i].tx) - px;
    const dy = sy(futures[i].ty) - py;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; bestI = i; }
  }
  return bestI;
}

function pointerAt(e) {
  const r = canvas.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
}

canvas.addEventListener("pointerdown", (e) => {
  if (phase !== "aim") return;
  /*
   * Capture is an optimisation, not a requirement -- it keeps a drag alive if
   * the thumb leaves the canvas. It must never be able to break input: an
   * uncaught throw here kills the whole handler and the game stops responding
   * to touch entirely, with no visible error. That is exactly what happened
   * under verify:browser, and a device that refuses capture for its own reasons
   * would have produced the same silent dead screen for a real player.
   */
  try { canvas.setPointerCapture(e.pointerId); } catch { /* drag still works */ }
  dragging = true;
  const [px, py] = pointerAt(e);
  const i = nearestFuture(px, py);
  if (i >= 0) select(i);
  e.preventDefault();
}, { passive: false });

canvas.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const [px, py] = pointerAt(e);
  const i = nearestFuture(px, py);
  if (i >= 0 && i !== picked) select(i);
  e.preventDefault();
}, { passive: false });

function endDrag(e) {
  if (!dragging) return;
  dragging = false;
  commit();
  if (e) e.preventDefault();
}
canvas.addEventListener("pointerup", endDrag, { passive: false });
canvas.addEventListener("pointercancel", endDrag, { passive: false });

// --- drawing ----------------------------------------------------------------
/*
 * PALETTE NOTE, from the accessibility guardrail: SHAPE carries meaning (rings
 * are anchors, and only anchors are rings) and BRIGHTNESS carries whether a
 * thing is acting on you. Hue is decorative only, so the whole scene survives
 * greyscale. Nothing here is announced by colour alone.
 */
const INK = "#0B1016";
const DIM = "#3A4753";
const MID = "#7C8B98";
const LIVE = "#F2F6F8";
const HOT = "#E08A3C";     // WHERE YOU WOULD GO -- the exit trajectory, only
const AIM = "#5FC2D6";     // WHAT YOU WOULD CATCH -- the targeted anchor, only
/*
 * These were one colour until verify:browser's control test caught it. With the
 * trajectory drawing disabled the pixel count did not move, because the check
 * was counting the highlighted anchor instead -- and on the opening frame the
 * player is airborne, so no trajectory exists to count in the first place.
 * Two distinct meanings need two distinct signals, for the check and for the
 * player. Shape still carries the primary meaning; this is secondary.
 */
const FLOOR = "#8C2F39";

function draw() {
  requestAnimationFrame(draw);
  if (!sim) return;

  camBottom = sim.camY - 6;

  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, H);

  // The rising floor. Brightness says it is acting on you.
  const fy = sy(sim.camY);
  ctx.strokeStyle = FLOOR;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(W, fy); ctx.stroke();
  ctx.fillStyle = "rgba(140,47,57,0.18)";
  ctx.fillRect(0, fy, W, H - fy);

  // Anchors. Ring = latchable. A spent anchor keeps the ring but loses its fill,
  // so "used up" is legible as absence rather than as a colour change.
  const lo = Math.max(0, Math.floor((camBottom - ANCHOR_Y0) / ANCHOR_SPACING) - 1);
  const hi = lo + Math.ceil(H / scale / ANCHOR_SPACING) + 3;
  for (let i = lo; i <= hi; i++) {
    const a = anchorAt(seed, i);
    const ax = sx(a.x), ay = sy(a.y);
    if (ay < -40 || ay > H + 40) continue;
    const spent = sim.spent.has(i);
    const isCaught = caught && caught.index === i;
    ctx.beginPath();
    ctx.arc(ax, ay, 9, 0, Math.PI * 2);
    ctx.strokeStyle = spent ? DIM : (isCaught ? AIM : MID);
    ctx.lineWidth = spent ? 1.5 : 2.5;
    ctx.stroke();
    if (!spent) {
      ctx.beginPath();
      ctx.arc(ax, ay, 3, 0, Math.PI * 2);
      ctx.fillStyle = isCaught ? AIM : MID;
      ctx.fill();
    }
  }

  // The scrubbable future -- the path the thumb rides.
  if (futures.length) {
    ctx.strokeStyle = "rgba(124,139,152,0.5)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(sx(futures[0].tx), sy(futures[0].ty));
    for (const f of futures) ctx.lineTo(sx(f.tx), sy(f.ty));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // THE EXIT TRAJECTORY. The whole milestone is this line.
  if (flight.length) {
    ctx.strokeStyle = HOT;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(sx(flight[0].x), sy(flight[0].y));
    for (const p of flight) ctx.lineTo(sx(p.x), sy(p.y));
    ctx.stroke();
    const tip = flight[flight.length - 1];
    ctx.beginPath();
    ctx.arc(sx(tip.x), sy(tip.y), 3.5, 0, Math.PI * 2);
    ctx.fillStyle = HOT; ctx.fill();
  }

  // Tether, from the anchor to wherever the thumb has put the release point.
  const marker = picked >= 0 ? futures[picked] : null;
  if (sim.latched && marker) {
    const a = anchorAt(seed, sim.anchorIndex);
    ctx.strokeStyle = LIVE;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx(a.x), sy(a.y));
    ctx.lineTo(sx(marker.x), sy(marker.y));
    ctx.stroke();
  }

  // The player, at the frame currently being chosen.
  if (marker) {
    ctx.beginPath();
    ctx.arc(sx(marker.x), sy(marker.y), 7, 0, Math.PI * 2);
    ctx.fillStyle = LIVE; ctx.fill();
  }
  // And a faint ghost at where they actually are now.
  ctx.beginPath();
  ctx.arc(sx(sim.x), sy(sim.y), 4, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(242,246,248,0.35)"; ctx.fill();

  drawHud();
}

function drawHud() {
  const left = anchorsLeft(sim);
  ctx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillStyle = MID;
  ctx.textBaseline = "top";
  ctx.fillText(`${Math.floor(distance(sim))}m`, 14, 14);
  ctx.fillText(`best ${best}m`, 14, 32);
  ctx.textAlign = "right";
  ctx.fillText(`try ${attempt}`, W - 14, 14);
  ctx.textAlign = "left";

  // Anchors left, as marks rather than a number: it is a budget, and a row of
  // marks reads as "how many do I have" faster than a digit does.
  for (let i = 0; i < ANCHOR_BUDGET; i++) {
    const x = W - 14 - (ANCHOR_BUDGET - i) * 13;
    ctx.beginPath();
    ctx.arc(x, 40, 4, 0, Math.PI * 2);
    if (i < left) { ctx.fillStyle = LIVE; ctx.fill(); }
    else { ctx.strokeStyle = DIM; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
}

function showOver(d) {
  const el = document.getElementById("over");
  document.getElementById("dist").textContent = `${d}m`;
  document.getElementById("sub").textContent =
    d >= best ? `best so far · ${ANCHOR_BUDGET - anchorsLeft(sim)} anchors`
              : `${best - d}m short of your best`;
  el.hidden = false;
}

document.getElementById("again").addEventListener("click", newAttempt);

// --- boot -------------------------------------------------------------------
window.addEventListener("resize", () => { resize(); });
resize();
seed = Number(new URLSearchParams(location.search).get("seed") || 209458) >>> 0;
sim = advanceToDecision();
buildFutures();
requestAnimationFrame(draw);

/**
 * Read-only introspection for verify:browser. Deliberately exposes no way to
 * influence a run -- a debug hook that could commit input would be a cheating
 * surface on a game whose entire differentiator is a leaderboard that cannot be
 * faked. Getters only.
 */
window.__dbg = {
  events: () => events.length,
  distance: () => (sim ? distance(sim) : 0),
  dead: () => !!(sim && sim.dead),
  latched: () => !!(sim && sim.latched),
  anchorsLeft: () => (sim ? anchorsLeft(sim) : 0),
  futures: () => futures.length,
  flight: () => flight.length,
};
