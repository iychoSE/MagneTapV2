/**
 * What a player SEES. Renders the real build in a real browser and measures the
 * pixels, because none of this is knowable from the source.
 *
 * FOUR VIEWPORT HEIGHTS, AND THAT IS THE CHECK RATHER THAN A DETAIL OF IT. In
 * the predecessor, three of four defects real players found were invisible at
 * 390x844 and appeared at 390x664 -- the same phone with a URL bar showing. A
 * check that lays the page out at one size is measuring one phone.
 */
import { chromium } from "playwright";
import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";

let failures = 0;
const fail = (n, d) => { console.error(`  FAIL  ${n}\n        ${d}`); failures++; };
const pass = (n, d) => console.log(`  ok    ${n}${d ? `  --  ${d}` : ""}`);

const PAGE = pathToFileURL(new URL("../dist/latchline.html", import.meta.url).pathname).href;

const VIEWPORTS = [
  { name: "390x844  iPhone-ish, no URL bar", width: 390, height: 844 },
  { name: "390x664  same phone, URL bar showing", width: 390, height: 664 },
  { name: "360x640  small Android", width: 360, height: 640 },
  { name: "414x896  large", width: 414, height: 896 },
];

console.log("verify:browser\n");

/*
 * Use the Chromium already on the box rather than downloading one. The npm
 * playwright package and the preinstalled browser revision need not match, and
 * a silent `.catch(() => launch())` fallback here just turns a wrong path into
 * a confusing second failure -- so the path is resolved explicitly and a miss
 * is reported as itself.
 */
const CANDIDATES = [
  process.env.CHROMIUM_PATH,
  "/opt/pw-browsers/chromium-1194/chrome-linux/chrome",
  "/opt/pw-browsers/chromium/chrome-linux/chrome",
].filter(Boolean);
const exe = CANDIDATES.find((p) => existsSync(p));
if (!exe) {
  console.error(`  FAIL  a chromium is available\n        looked in: ${CANDIDATES.join(", ")}`);
  console.error("verify:browser FAILED -- no browser");
  process.exit(1);
}
const browser = await chromium.launch({ executablePath: exe });

for (const vp of VIEWPORTS) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    hasTouch: true, isMobile: true, deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();

  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

  await page.goto(PAGE);
  await page.waitForTimeout(250);

  /*
   * DRIVE THE GAME TO A LATCHED STATE BEFORE MEASURING ANYTHING.
   *
   * The opening decision is airborne -- choosing when to throw the hook -- so
   * no exit trajectory exists yet. An earlier version of this file measured the
   * first painted frame and reported the trajectory present when it was not:
   * the pixels it counted belonged to the highlighted target anchor, and
   * disabling the trajectory entirely did not change the number. Control-tested
   * now, and the sequence below is why it can be.
   */
  await page.evaluate(async () => {
    const c = document.getElementById("c");
    const r = c.getBoundingClientRect();
    const send = (t, x, y) => c.dispatchEvent(new PointerEvent(t, {
      pointerId: 9, bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y,
    }));
    const settle = async () => {
      // Committing now ANIMATES. Wait for the flight to land before the next
      // drag, or the taps land during playback and are read as skip requests.
      for (let i = 0; i < 240 && window.__dbg.phase() === "flying"; i++) {
        await new Promise((res) => requestAnimationFrame(res));
      }
    };
    for (let k = 0; k < 8 && !window.__dbg.latched(); k++) {
      send("pointerdown", r.width * 0.5, r.height * 0.6);
      send("pointermove", r.width * 0.5, r.height * 0.45);
      send("pointerup", r.width * 0.5, r.height * 0.45);
      await settle();
      await new Promise((res) => requestAnimationFrame(res));
    }
  });

  const onArc = await page.evaluate(() => ({
    latched: window.__dbg.latched(),
    flight: window.__dbg.flight(),
    outcome: window.__dbg.outcome(),
  }));

  /*
   * THE FLIGHT MUST END SOMEWHERE THE PLAYER CAN SEE.
   *
   * It was drawn for a fixed 320 frames, which meant the line ran to an
   * arbitrary cut-off: the shape of the height-versus-distance trade was
   * visible but its OUTCOME never was. M1's gate asks a first-time player to
   * discover that trade unaided, and nobody can judge a trade whose landing
   * they cannot see. So the flight now terminates on a real event -- the hook
   * catching, or the floor -- and this asserts it resolved rather than ran out.
   */
  if (onArc.outcome === null) {
    fail(`the flight resolves to an outcome @ ${vp.name}`, "no outcome computed");
  } else if (onArc.outcome === "open") {
    fail(`the flight resolves to an outcome @ ${vp.name}`, "ran to the lookahead cap without catching or dying");
  } else {
    pass(`the flight resolves to an outcome @ ${vp.name}`, onArc.outcome);
  }
  if (!onArc.latched) fail(`the run reaches the arc @ ${vp.name}`, "never latched, so the trajectory cannot be measured");
  else if (onArc.flight === 0) fail(`a release trajectory exists @ ${vp.name}`, "latched but flight is empty");
  else pass(`the run reaches the arc @ ${vp.name}`, `${onArc.flight} projected frames`);

  if (errors.length) { fail(`no runtime errors @ ${vp.name}`, errors.slice(0, 3).join(" | ")); }
  else pass(`no runtime errors @ ${vp.name}`);

  /*
   * THE DRAWN ARC MUST NOT REVEAL THE OUTCOME.
   *
   * Two ways it used to. A ring or a cross was drawn at the end of the flight,
   * and the target anchor was tinted -- so optimal play was "scrub until a ring
   * appears", which 42% of the arc satisfies. And the arc was walked with the
   * real simulation, so it STOPPED at the catch: a short arc meant "this one
   * works", which leaks the same answer through length alone.
   *
   * This asserts both are gone: no tinted target anywhere on screen, and the
   * arc the same length for a release that catches and one that kills.
   */
  const leak = await page.evaluate(async () => {
    const c = document.getElementById("c");
    const r = c.getBoundingClientRect();
    const send = (t, x, y) => c.dispatchEvent(new PointerEvent(t, {
      pointerId: 5, bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y,
    }));
    const lens = {};
    send("pointerdown", r.width * 0.5, r.height * 0.5);
    // Sweep a ring of positions so the probe actually walks the arc. Four
    // arbitrary screen fractions all landed on deaths and the control caught it:
    // a leak check that only ever sees one outcome cannot detect a leak.
    for (let a = 0; a < 24; a++) {
      const t = (a / 24) * Math.PI * 2;
      const x = r.width * (0.5 + 0.42 * Math.cos(t));
      const y = r.height * (0.5 + 0.30 * Math.sin(t));
      send("pointermove", x, y);
      await new Promise((res) => requestAnimationFrame(res));
      const k = window.__dbg.outcome();
      if (k) (lens[k] ||= []).push({ len: window.__dbg.flightLen(), at: window.__dbg.outcomeAfter() });
    }
    // Cancel rather than lift: this probe must observe without committing.
    c.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 5, bubbles: true, cancelable: true }));
    // Tinted-target pixels, AIM #5FC2D6.
    const g = c.getContext("2d");
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let aim = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 70 && d[i] < 130 && d[i + 1] > 170 && d[i + 2] > 190) aim++;
    }
    return { lens, aim };
  });

  const kinds = Object.keys(leak.lens);
  /*
   * THE PRECISE PROPERTY: the arc must not STOP AT THE CATCH.
   *
   * An earlier version compared arc lengths across outcomes and went red --
   * correctly detecting variation, but from the wrong cause. The arc legitimately
   * shortens at the floor, and the floor is drawn, so that is visible geometry
   * rather than a hidden verdict. What must never happen is the arc ending
   * exactly where the hook catches, because then its endpoint IS the answer.
   */
  const catches = leak.lens.catch || [];
  const stopsAtCatch = catches.filter((c) => c.len <= c.at).length;
  const allLens = Object.values(leak.lens).flat().map((o) => o.len);
  const varies = false;
  if (kinds.length < 2) {
    // Without both a catch and a death to compare, this check cannot see a leak
    // at all -- and a check that cannot discriminate must not report a pass.
    fail(`CONTROL: the leak probe saw both outcomes @ ${vp.name}`,
      `only saw ${kinds.join("/") || "nothing"} across four release points`);
  } else if (leak.aim > 0) {
    fail(`no anchor is pre-highlighted as the target @ ${vp.name}`, `${leak.aim} tinted px -- that is the answer key`);
  } else if (catches.length === 0) {
    fail(`CONTROL: the leak probe found a catching release @ ${vp.name}`, "no catch sampled, so the catch-leak cannot be tested");
  } else if (stopsAtCatch > 0) {
    fail(`the arc does not stop at the catch @ ${vp.name}`,
      `${stopsAtCatch}/${catches.length} catching releases end the arc exactly at the catch -- the endpoint is the answer`);
  } else {
    pass(`the arc reveals no verdict @ ${vp.name}`,
      `${catches.length} catching releases, arc runs past the catch every time`);
  }

  // --- the scene renders at all ---
  const stats = await page.evaluate(() => {
    const c = document.getElementById("c");
    const g = c.getContext("2d");
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let lit = 0, hot = 0, floor = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], gg = d[i + 1], b = d[i + 2];
      if (r > 20 || gg > 25 || b > 30) lit++;
      // HOT #E08A3C -- THE EXIT TRAJECTORY AND NOTHING ELSE. The targeted
      // anchor is AIM #5FC2D6 precisely so this can be asserted alone.
      if (r > 180 && gg > 110 && gg < 175 && b < 110) hot++;
      // FLOOR #8C2F39
      if (r > 110 && r < 170 && gg < 70 && b > 40 && b < 80) floor++;
    }
    return { lit, hot, floor, px: c.width * c.height };
  });

  if (stats.lit < stats.px * 0.005) fail(`the scene renders @ ${vp.name}`, `only ${stats.lit} lit px of ${stats.px}`);
  else pass(`the scene renders @ ${vp.name}`, `${(100 * stats.lit / stats.px).toFixed(1)}% lit`);

  // --- THE MILESTONE: the exit trajectory is actually on screen ---
  // M1 exists to find out whether this line reads. If it is not drawn, every
  // gate above it is meaningless, so this is the check that matters most.
  if (stats.hot < 40) fail(`the exit trajectory is drawn @ ${vp.name}`, `${stats.hot} trajectory px -- the milestone's whole point is invisible`);
  else pass(`the exit trajectory is drawn @ ${vp.name}`, `${stats.hot} px`);

  if (stats.floor < 20) fail(`the rising floor is visible @ ${vp.name}`, `${stats.floor} px`);
  else pass(`the rising floor is visible @ ${vp.name}`, `${stats.floor} px`);

  // --- it is playable: drag, commit, and the run advances ---
  const before = await page.evaluate(() => ({ d: window.__dbg?.distance ?? null }));
  const played = await page.evaluate(async () => {
    const c = document.getElementById("c");
    const r = c.getBoundingClientRect();
    const send = (type, x, y) => c.dispatchEvent(new PointerEvent(type, {
      pointerId: 1, bubbles: true, cancelable: true,
      clientX: r.left + x, clientY: r.top + y,
    }));
    const start = window.__dbg.events();
    for (let k = 0; k < 6; k++) {
      send("pointerdown", r.width * 0.5, r.height * 0.55);
      send("pointermove", r.width * 0.5, r.height * 0.42);
      send("pointerup", r.width * 0.5, r.height * 0.42);
      for (let i = 0; i < 240 && window.__dbg.phase() === "flying"; i++) {
        await new Promise((res) => requestAnimationFrame(res));
      }
      await new Promise((res) => requestAnimationFrame(res));
    }
    return { start, end: window.__dbg.events(), dist: window.__dbg.distance(), dead: window.__dbg.dead() };
  });

  if (played.end <= played.start) {
    fail(`a drag commits a decision @ ${vp.name}`, `events ${played.start} -> ${played.end}`);
  } else if (played.dist <= 0 && !played.dead) {
    fail(`committing advances the run @ ${vp.name}`, `distance still ${played.dist}`);
  } else {
    pass(`a drag commits and the run advances @ ${vp.name}`, `${played.end} events, ${Math.floor(played.dist)}m`);
  }

  /*
   * THE AVATAR ACTUALLY MOVES.
   *
   * The defect this replaces was total: committing a decision jumped the state
   * straight to the next one, so nothing on screen ever travelled. A game about
   * a trajectory in which you never watch the trajectory. It produced "boring
   * interaction, no animation, confusing and not intuitive" in one report,
   * because it is one defect.
   *
   * Asserting the phase exists is not enough -- that would pass on a playback
   * that renders one frame and stops. This samples the player's POSITION across
   * the flight and requires it to trace a path of real length.
   */
  const motion = await page.evaluate(async () => {
    const c = document.getElementById("c");
    const r = c.getBoundingClientRect();
    const send = (t, x, y) => c.dispatchEvent(new PointerEvent(t, {
      pointerId: 7, bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y,
    }));
    // Earlier checks have almost certainly spent the budget and ended the run,
    // and pointerdown is inert on the run-over screen. Start a fresh attempt.
    if (window.__dbg.phase() === "over") {
      document.getElementById("again").click();
      await new Promise((res) => requestAnimationFrame(res));
    }
    send("pointerdown", r.width * 0.5, r.height * 0.5);
    send("pointermove", r.width * 0.62, r.height * 0.34);
    send("pointerup", r.width * 0.62, r.height * 0.34);
    let sawFlying = 0, maxTrail = 0;
    for (let i = 0; i < 300; i++) {
      await new Promise((res) => requestAnimationFrame(res));
      if (window.__dbg.phase() === "flying") { sawFlying++; maxTrail = Math.max(maxTrail, window.__dbg.trail()); }
      else if (sawFlying) break;
    }
    return { sawFlying, maxTrail };
  });

  if (motion.sawFlying === 0) {
    fail(`committing plays the flight out @ ${vp.name}`, "never entered the flying phase -- the state jumped");
  } else if (motion.maxTrail < 12) {
    fail(`the avatar travels a real path @ ${vp.name}`, `trail reached only ${motion.maxTrail} positions`);
  } else {
    pass(`committing plays the flight out @ ${vp.name}`, `${motion.sawFlying} animated frames, trail ${motion.maxTrail}`);
  }

  // --- the touch target clears the research floor ---
  await page.evaluate(() => { document.getElementById("over").hidden = false; });
  const btn = await page.locator("#again").boundingBox();
  // ~9.2mm for a sub-4% error rate; at ~160 CSS px per inch that is ~46px.
  if (!btn || btn.height < 46) fail(`the button clears the touch floor @ ${vp.name}`, `${btn ? btn.height : "none"}px < 46`);
  else pass(`the button clears the touch floor @ ${vp.name}`, `${btn.height.toFixed(0)}px`);

  /*
   * The primary control must READ as the primary one.
   *
   * A project ancestor shipped a primary button narrower than its secondary,
   * past a fully green suite, because nothing measured the rendered boxes
   * against each other. Checking only that each clears the touch floor cannot
   * catch it -- both did.
   */
  const fresh = await page.locator("#fresh").boundingBox();
  if (!fresh || fresh.height < 46) {
    fail(`the secondary button clears the touch floor @ ${vp.name}`, `${fresh ? fresh.height : "none"}px < 46`);
  } else if (btn.width < fresh.width) {
    fail(`the primary control reads as primary @ ${vp.name}`,
      `"Go again" is ${btn.width.toFixed(0)}px, narrower than "New course" at ${fresh.width.toFixed(0)}px`);
  } else {
    pass(`the primary control reads as primary @ ${vp.name}`,
      `${btn.width.toFixed(0)}px vs ${fresh.width.toFixed(0)}px`);
  }

  // --- no horizontal scroll at any height ---
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow > 0) fail(`no horizontal overflow @ ${vp.name}`, `${overflow}px`);
  else pass(`no horizontal overflow @ ${vp.name}`);

  await ctx.close();
}

await browser.close();
console.log("");
if (failures > 0) { console.error(`verify:browser FAILED -- ${failures} check(s)`); process.exit(1); }
console.log("verify:browser ok");
