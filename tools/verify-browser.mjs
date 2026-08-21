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
    for (let k = 0; k < 8 && !window.__dbg.latched(); k++) {
      send("pointerdown", r.width * 0.5, r.height * 0.6);
      send("pointermove", r.width * 0.5, r.height * 0.45);
      send("pointerup", r.width * 0.5, r.height * 0.45);
      await new Promise((res) => requestAnimationFrame(res));
    }
    await new Promise((res) => requestAnimationFrame(res));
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
