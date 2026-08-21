/**
 * The client. Renders the simulation and collects untimed decisions.
 *
 * NOT THE SIMULATION -- may use any maths it likes. Nothing here can invalidate
 * a replay, which is why every unit of feel in this file is free.
 *
 * ---------------------------------------------------------------------------
 * THE SHAPE, AND THE HALF THAT WAS MISSING
 *
 * Aim untimed, then WATCH IT HAPPEN. The player drags round the arc for as long
 * as they like, lifts, and then the run plays out at real speed: the swing
 * carries round to the release point, the tether snaps, the flight arcs away,
 * and the hook catches or the floor does.
 *
 * The first version had no playback at all. Committing jumped the state
 * straight to the next decision, so the avatar never moved -- in a game whose
 * entire subject is a trajectory. Owner's report: "boring interaction, no
 * animation, confusing and not intuitive". All of that is one defect. A plan
 * you never see executed is a diagram, not a game.
 *
 * Deliberating is still untimed. Only the CONSEQUENCE is animated -- the same
 * arrangement golf and artillery games have used forever: take as long as you
 * want to aim, then watch the shot.
 * ---------------------------------------------------------------------------
 */

const LOOKAHEAD = 420;      // frames of arc offered to the scrubber
const FLIGHT_DRAW = 320;    // frames of arc drawn. FIXED -- a variable length leaks the outcome
const TRAIL = 46;           // positions kept behind the player during playback
const HITSTOP = 5;          // frames frozen on a catch. The highest-return effect there is.

// --- world <-> screen -------------------------------------------------------
let W = 0, H = 0, DPR = 1;
const canvas = document.getElementById("c");
const ctx = canvas.getContext("2d", { alpha: false });
let scale = 1, camBottom = 0, camShake = 0;

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 3);
  W = canvas.clientWidth; H = canvas.clientHeight;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  scale = W / (TRACK_MAX - TRACK_MIN);
}
const sx = (wx) => (wx - TRACK_MIN) * scale;
const sy = (wy) => H - (wy - camBottom) * scale;

// --- run state --------------------------------------------------------------
let seed = 209458;
let events = [];
let attempt = 1, best = 0;
let sim = null;
let phase = "aim";        // "aim" | "flying" | "over"
let futures = [], picked = -1, flight = [], outcome = null;

// playback
let play = null;          // the sim being animated
let playAcc = 0;          // fractional frames owed
let freeze = 0;           // hitstop counter
let trail = [];
let flash = 0;            // catch flash, 0..1
let lastT = 0;

function rebuildFrom(frame) {
  const s = createSim(seed);
  let next = 0;
  while (s.frame < frame && !s.dead) {
    while (next < events.length && events[next] === s.frame) { release(s); next++; }
    step(s);
  }
  while (next < events.length && events[next] === s.frame) { release(s); next++; }
  return s;
}

/** Advance to the next decision: on the arc, with all committed input consumed. */
function advanceToDecision() {
  const s = createSim(seed);
  let next = 0;
  while (!s.dead) {
    while (next < events.length && events[next] === s.frame) { release(s); next++; }
    if (next >= events.length && s.latched) break;
    step(s);
  }
  return s;
}

function buildFutures() {
  futures = []; picked = -1; flight = []; outcome = null;
  if (!sim || sim.dead || !sim.latched) return;
  const s = rebuildFrom(sim.frame);
  for (let i = 0; i < LOOKAHEAD; i++) {
    step(s);
    if (s.dead || !s.latched) break;
    futures.push({ frame: s.frame, x: s.x, y: s.y });
  }
  if (futures.length) select(Math.min(60, futures.length - 1));
}

/**
 * Choose a release point. THE FLIGHT IS DRAWN; THE VERDICT IS NOT.
 *
 * projectRelease is pure ballistics and knows nothing about catching, so the
 * arc is the same length whether the release is brilliant or fatal. Walking the
 * real sim instead would stop at the catch and the LENGTH would leak the answer.
 */
function select(i) {
  if (i < 0 || i >= futures.length) return;
  picked = i;
  const f = futures[i];
  const s = rebuildFrom(f.frame);
  flight = []; outcome = null;
  if (!s.latched) return;
  release(s);
  flight = projectRelease(s, FLIGHT_DRAW).map((p) => ({ x: p.x, y: p.y }));

  const probe = rebuildFrom(f.frame);
  release(probe);
  for (let k = 0; k < 900; k++) {
    step(probe);
    if (probe.dead) { outcome = { kind: "die", after: k + 1, x: probe.x, y: probe.y }; return; }
    if (probe.latched) {
      const a = anchorAt(seed, probe.anchorIndex);
      outcome = { kind: "catch", after: k + 1, x: a.x, y: a.y, index: probe.anchorIndex };
      return;
    }
  }
  outcome = { kind: "open", after: 900, x: probe.x, y: probe.y };
}

/** Commit, and hand over to playback rather than jumping the state. */
function commit() {
  if (picked < 0 || !futures.length) return;
  const f = futures[picked];
  if (f.frame <= (events.length ? events[events.length - 1] : -1)) return;
  events.push(f.frame);
  play = rebuildFrom(sim.frame);
  playAcc = 0; trail = []; freeze = 0;
  phase = "flying";
}

/** Step the animating sim, applying committed releases as their frames arrive. */
function advancePlay(frames) {
  let n = Math.min(frames, 40);
  while (n-- > 0) {
    if (play.dead) break;
    let i = 0, applied = false;
    for (const e of events) { if (e === play.frame) applied = true; i++; }
    if (applied) release(play);
    step(play);
    trail.push({ x: play.x, y: play.y });
    if (trail.length > TRAIL) trail.shift();
    if (play.dead) break;
    // Arrived at the next decision.
    if (play.latched && play.frame > events[events.length - 1]) {
      flash = 1; freeze = HITSTOP; camShake = 5;
      return true;
    }
  }
  return false;
}

function finishPlayback() {
  sim = play; play = null;
  if (sim.dead) { endRun(); } else { phase = "aim"; buildFutures(); }
}

function endRun() {
  phase = "over";
  const d = Math.floor(distance(sim));
  if (d > best) best = d;
  document.getElementById("dist").textContent = `${d}m`;
  document.getElementById("courseid").textContent = `COURSE ${seed.toString(36).toUpperCase()}`;
  document.getElementById("sub").textContent =
    d >= best ? `your best on this course` : `${best - d}m short of your best`;
  document.getElementById("over").hidden = false;
}

function newAttempt() {
  events = []; attempt++; phase = "aim"; play = null; trail = []; flash = 0;
  sim = advanceToDecision();
  document.getElementById("over").hidden = true;
  buildFutures();
}
function newCourse() {
  seed = (Math.floor(Math.random() * 0xffffffff) >>> 0);
  attempt = 0; best = 0; newAttempt();
}

// --- input ------------------------------------------------------------------
let dragging = false;
function pointerAt(e) { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
function nearestFuture(px, py) {
  let bi = -1, bd = Infinity;
  for (let i = 0; i < futures.length; i++) {
    const dx = sx(futures[i].x) - px, dy = sy(futures[i].y) - py;
    const d = dx * dx + dy * dy;
    if (d < bd) { bd = d; bi = i; }
  }
  return bi;
}

canvas.addEventListener("pointerdown", (e) => {
  // Touching during playback fast-forwards it. An impatient player must never
  // be made to sit through an animation they have already understood.
  if (phase === "flying") { while (play && !advancePlay(30) && !play.dead); finishPlayback(); e.preventDefault(); return; }
  if (phase !== "aim") return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* drag still works */ }
  dragging = true;
  const [px, py] = pointerAt(e);
  const i = nearestFuture(px, py); if (i >= 0) select(i);
  e.preventDefault();
}, { passive: false });

canvas.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const [px, py] = pointerAt(e);
  const i = nearestFuture(px, py);
  if (i >= 0 && i !== picked) select(i);
  e.preventDefault();
}, { passive: false });

/** Lifting commits. A CANCELLED pointer -- a call, an edge swipe, palm
 *  rejection -- abandons the drag, because that is not a decision the player
 *  made, in a game where it is the only input. */
function endDrag(e, doCommit) {
  if (!dragging) return;
  dragging = false;
  if (doCommit) commit();
  if (e) e.preventDefault();
}
canvas.addEventListener("pointerup", (e) => endDrag(e, true), { passive: false });
canvas.addEventListener("pointercancel", (e) => endDrag(e, false), { passive: false });

// --- palette ----------------------------------------------------------------
/* Shape carries meaning (only anchors are rings) and brightness carries whether
 * a thing is acting on you. Hue is secondary, so the scene survives greyscale. */
const BG_TOP = "#0C1219", BG_BOT = "#131C26";
const DIM = "#33414E", MID = "#6E8494", LIVE = "#F4F8FA";
const HOT = "#F2994A", FLOOR = "#9C3341";

function draw(t) {
  requestAnimationFrame(draw);
  const dt = lastT ? Math.min((t - lastT) / 1000, 0.05) : 0;
  lastT = t;

  if (phase === "flying" && play) {
    if (freeze > 0) { freeze--; if (freeze === 0) finishPlayback(); }
    else {
      playAcc += dt * FPS;
      const whole = Math.floor(playAcc);
      if (whole > 0) {
        playAcc -= whole;
        if (advancePlay(whole)) { /* arrived: hitstop runs next frame */ }
        else if (play && play.dead) { finishPlayback(); }
      }
    }
  }
  flash *= 0.88; camShake *= 0.82;

  const shown = phase === "flying" && play ? play : sim;
  if (!shown) return;
  camBottom = shown.camY - 6;

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, BG_TOP); g.addColorStop(1, BG_BOT);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  ctx.save();
  if (camShake > 0.2) ctx.translate((Math.random() - 0.5) * camShake, (Math.random() - 0.5) * camShake);

  drawFloor(shown);
  drawAnchors(shown);
  if (phase === "aim") drawAim();
  else drawFlight();
  drawPlayer(shown);
  ctx.restore();
  drawHud(shown);
}

function drawFloor(s) {
  const fy = sy(s.camY);
  const grad = ctx.createLinearGradient(0, fy, 0, H);
  grad.addColorStop(0, "rgba(156,51,65,0.34)"); grad.addColorStop(1, "rgba(156,51,65,0.05)");
  ctx.fillStyle = grad; ctx.fillRect(0, fy, W, H - fy);
  ctx.strokeStyle = FLOOR; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(W, fy); ctx.stroke();
}

function drawAnchors(s) {
  const lo = Math.max(0, Math.floor((camBottom - ANCHOR_Y0) / ANCHOR_SPACING) - 1);
  const hi = lo + Math.ceil(H / scale / ANCHOR_SPACING) + 3;
  for (let i = lo; i <= hi; i++) {
    const a = anchorAt(seed, i);
    const ax = sx(a.x), ay = sy(a.y);
    if (ay < -40 || ay > H + 40) continue;
    const spent = s.spent.has(i);
    const live = s.latched && s.anchorIndex === i;
    if (live && flash > 0.02) {
      ctx.beginPath(); ctx.arc(ax, ay, 12 + 26 * flash, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(242,153,74,${flash * 0.7})`; ctx.lineWidth = 2.5; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(ax, ay, 10, 0, Math.PI * 2);
    ctx.strokeStyle = spent ? DIM : (live ? HOT : MID);
    ctx.lineWidth = spent ? 1.5 : 3; ctx.stroke();
    if (!spent) {
      ctx.beginPath(); ctx.arc(ax, ay, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = live ? HOT : MID; ctx.fill();
    }
  }
}

function drawAim() {
  if (futures.length) {
    ctx.strokeStyle = "rgba(110,132,148,0.42)"; ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 6]); ctx.beginPath();
    ctx.moveTo(sx(futures[0].x), sy(futures[0].y));
    for (const f of futures) ctx.lineTo(sx(f.x), sy(f.y));
    ctx.stroke(); ctx.setLineDash([]);
  }
  /* The arc, and NOTHING at the end of it. A ring or cross there told the
   * player the answer before they committed, which made the game a lookup. */
  if (flight.length) {
    ctx.strokeStyle = HOT; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(sx(flight[0].x), sy(flight[0].y));
    for (const p of flight) ctx.lineTo(sx(p.x), sy(p.y));
    ctx.stroke(); ctx.lineCap = "butt";
  }
  const m = picked >= 0 ? futures[picked] : null;
  if (m && sim.latched) {
    const a = anchorAt(seed, sim.anchorIndex);
    ctx.strokeStyle = LIVE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx(a.x), sy(a.y)); ctx.lineTo(sx(m.x), sy(m.y)); ctx.stroke();
    ctx.beginPath(); ctx.arc(sx(m.x), sy(m.y), 9, 0, Math.PI * 2);
    ctx.fillStyle = LIVE; ctx.fill();
  }
}

/** Persistence: the world remembers where you have been. */
function drawFlight() {
  if (trail.length < 2) return;
  for (let i = 1; i < trail.length; i++) {
    const a = i / trail.length;
    ctx.strokeStyle = `rgba(242,153,74,${a * 0.55})`;
    ctx.lineWidth = 1 + a * 3.5; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(sx(trail[i - 1].x), sy(trail[i - 1].y));
    ctx.lineTo(sx(trail[i].x), sy(trail[i].y));
    ctx.stroke();
  }
  ctx.lineCap = "butt";
}

function drawPlayer(s) {
  if (s.latched) {
    const a = anchorAt(seed, s.anchorIndex);
    ctx.strokeStyle = LIVE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx(a.x), sy(a.y)); ctx.lineTo(sx(s.x), sy(s.y)); ctx.stroke();
  }
  const px = sx(s.x), py = sy(s.y);
  const punch = 1 + flash * 0.7;
  ctx.beginPath(); ctx.arc(px, py, 11 * punch, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(244,248,250,${0.14 + flash * 0.25})`; ctx.fill();
  ctx.beginPath(); ctx.arc(px, py, 7 * punch, 0, Math.PI * 2);
  ctx.fillStyle = LIVE; ctx.fill();
}

function drawHud(s) {
  const left = anchorsLeft(s);
  ctx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillStyle = MID; ctx.textBaseline = "top";
  ctx.fillText(`${Math.floor(distance(s))}m`, 14, 14);
  if (best > 0) ctx.fillText(`best ${best}m`, 14, 32);
  // A row of marks, not a digit: "how many do I have left" reads faster as shape.
  for (let i = 0; i < ANCHOR_BUDGET; i++) {
    const x = W - 16 - (ANCHOR_BUDGET - i) * 15;
    ctx.beginPath(); ctx.arc(x, 22, 5, 0, Math.PI * 2);
    if (i < left) { ctx.fillStyle = LIVE; ctx.fill(); }
    else { ctx.strokeStyle = DIM; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  const hint = document.getElementById("hint");
  hint.textContent = phase === "flying" ? "tap to skip"
    : phase === "aim" ? "drag to aim · let go to fly" : "";
}

document.getElementById("again").addEventListener("click", newAttempt);
document.getElementById("fresh").addEventListener("click", newCourse);
window.addEventListener("resize", resize);
resize();
seed = Number(new URLSearchParams(location.search).get("seed") || 209458) >>> 0;
sim = advanceToDecision();
buildFutures();
requestAnimationFrame(draw);

/** Read-only introspection for verify:browser. Getters only -- a debug hook
 *  that could commit input would be a cheating surface on a game whose whole
 *  differentiator is a leaderboard that cannot be faked. */
window.__dbg = {
  events: () => events.length,
  distance: () => (sim ? distance(sim) : 0),
  dead: () => !!(sim && sim.dead),
  latched: () => !!(sim && sim.latched),
  anchorsLeft: () => (sim ? anchorsLeft(sim) : 0),
  futures: () => futures.length,
  flight: () => flight.length,
  flightLen: () => flight.length,
  outcome: () => (outcome ? outcome.kind : null),
  outcomeAfter: () => (outcome ? outcome.after : -1),
  phase: () => phase,
  trail: () => trail.length,
};
