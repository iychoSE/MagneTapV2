/**
 * The tuning surface.
 *
 * CONVENTION, CARRIED FROM THE PREDECESSOR AND WORTH KEEPING: every constant
 * here carries a comment saying what it was measured against, or -- while the
 * game is this young -- that it is an unmeasured guess. Six months from now a
 * value with no comment looks arbitrary and gets changed, and the failure it
 * was protecting against comes back.
 *
 * Most of these are currently GUESSES. They are marked. Do not treat a marked
 * guess as load-bearing, and replace the marker with a measurement the moment
 * one exists.
 */

/** Bump on ANY change in this file. Replays are only comparable within one. */
export const CONFIG_VERSION = 6;

/** The simulation advances in whole steps of this rate. Never frame delta. */
export const FPS = 120;

// ---------------------------------------------------------------------------
// The swing
// ---------------------------------------------------------------------------

/**
 * Frames for one full revolution of the tether. 300 = 2.5 seconds.
 *
 * NOT A FREE PARAMETER IN ONE RESPECT: it is chosen so a revolution is a WHOLE
 * number of frames. Round numbers here make every downstream check easier to
 * write and every bug easier to see.
 *
 * The value 300 is a guess, but a reasoned one: exit speed is omega * r, so the
 * period sets the whole speed range. At 300 the range across the legal radii is
 * 30 u/s (r=12) to 85.5 u/s (r=34), which tops out near where the predecessor
 * measured a crossing stops being solvable at all (~92 u/s). A shorter period
 * pushes the top of the range past that ceiling.
 */
export const SWING_PERIOD_FRAMES = 300;

/**
 * cos and sin of 2*pi / SWING_PERIOD_FRAMES, as DECIMAL LITERALS.
 *
 * THEY MUST STAY LITERALS. Writing `Math.cos(2 * Math.PI / 300)` would put an
 * implementation-defined function into the deterministic path even though it
 * runs exactly once -- V8, JavaScriptCore and Hermes may each return a
 * different last bit, and one bit of difference in the rotation constant
 * compounds over thousands of frames into a different run.
 *
 * Regenerate with `npm run gen:swing` if SWING_PERIOD_FRAMES changes. That
 * script prints these lines; paste them, do not compute them.
 *
 *   theta = 2*pi/300 = 0.020943951023931952 rad/frame
 */
export const SWING_COS = 0.9997806834748455;
export const SWING_SIN = 0.020942419883356957;

/**
 * Angular speed, rad/frame. Equal to theta above, and also a literal.
 *
 * Exit speed is SWING_OMEGA * r, which is the entire risk/reward economy of the
 * game in one multiply: latch wide, leave fast, travel further -- and swing
 * wider, take longer, and arrive at the next anchor with less margin.
 */
export const SWING_OMEGA = 0.020943951023931952;

/**
 * Frames after a release before the hook can fire again. 30 = a quarter second.
 *
 * WITHOUT THIS THE GAME HAS NO FLIGHT. Once the hook fired automatically, a
 * release taken anywhere near another anchor re-caught it on the very next
 * frame -- measured at a flight length of ONE. The player let go and simply
 * swapped anchors, so the release bought no height, no distance, and no
 * decision. "Let go to fly" has to mean flight.
 *
 * It is also the honest reading of the object: a grappling hook takes a moment
 * to reel in and throw again. The cost is that a release very close to the next
 * anchor now misses it, which is a real tradeoff being priced rather than a
 * restriction -- exactly what the design wants.
 *
 * GUESS. 30 frames is the shortest gap that reads as flight rather than as a
 * stutter. Tune against the persona harness at M2; if it turns out that almost
 * every release is cooldown-limited, this is too high.
 */
export const RELATCH_COOLDOWN = 30;

/**
 * How many anchors a run gets. THE RUN'S ONLY BOUND, and the whole economy.
 *
 * WHY A BUDGET RATHER THAN A FINISH LINE. Both bound a run, but a finish line
 * caps the score: everyone who reaches it ties, and a leaderboard where the
 * good players are indistinguishable is not a leaderboard. A budget bounds the
 * run -- the anchors run out, you fly, you fall, the run ends -- without
 * capping what a better player can do with the same allowance.
 *
 * It is also what makes every latch a decision rather than a reflex. An anchor
 * is a withdrawal, so "which one, and where do I let go" is priced. The
 * predecessor's central failure was greed with no downside; this is the
 * downside, and it is structural rather than tuned.
 *
 * WAS 8, AND 8 DID NOTHING. verify:swing reported the bot spending the full
 * budget on only one seed in five -- on the other four it died with anchors
 * still in hand, so the cap constrained nobody and the safe catch was free.
 *
 * That mattered more than it looked. Measured, a swing typically offers a safe
 * anchor through a ~95-frame window and a greedier one worth ~19 units more
 * height through a window of 3-29 frames. With anchors effectively unlimited
 * there is no reason to ever take the greedy one, so the tradeoff the physics
 * provides was never presented as a choice. Greed with no downside is the
 * predecessor's central failure, and it had reappeared here.
 *
 * 5 is chosen so the safe route runs out before the run does. Still a guess,
 * but now a guess with a stated job: make spending an anchor on the easy catch
 * cost something. Measure it against the persona harness at M2.
 */
export const ANCHOR_BUDGET = 5;

/**
 * How far a press will reach for an anchor, and therefore the largest tether.
 *
 * GUESS. It is the cap on exit speed (34 * omega * 120 = 85.5 u/s), so it is
 * doing the same job the predecessor's speed ceiling did, and it wants the same
 * kind of scrutiny: above it, arriving at the next anchor may stop being
 * solvable.
 */
export const LATCH_RANGE = 34;

/**
 * Shortest legal tether. Guards the r -> 0 singularity, where the unit vector
 * is undefined and exit speed collapses to nothing.
 *
 * GUESS, but the floor has to exist: without it, a press while overlapping an
 * anchor divides by ~0.
 */
export const MIN_LATCH_RADIUS = 4;

/**
 * How far BEHIND the player an anchor may sit and still be latchable.
 *
 * GUESS. Zero would mean an anchor level with you is already too late, which
 * reads as the controls failing. A large value lets a player fish backwards for
 * a missed anchor, which removes the cost of missing one.
 */
export const LATCH_BEHIND = 10;

// ---------------------------------------------------------------------------
// Ballistics
// ---------------------------------------------------------------------------

/**
 * Downward acceleration, units per frame per frame.
 *
 * GUESS, but constrained from two sides and MEASURED against both:
 *   - from rest it must take about 1.8s to fall CAM_FOLLOW, so a player who
 *     does nothing has a moment to react rather than 0.85s. The first value
 *     tried here (0.0045 with CAM_FOLLOW 46) killed an idle player in 102
 *     frames, which verify:swing now asserts against.
 *   - a mid-radius release (r=28, 0.586 u/frame) rises about 57 units and hangs
 *     about 1.6s, so an arc is a readable shape rather than a twitch or a drift.
 */
export const GRAVITY = 0.0030;

/** Track edges. The player is clamped here; walls are not lethal. */
export const TRACK_MIN = 0;
export const TRACK_MAX = 100;

// ---------------------------------------------------------------------------
// The camera, which is also the failure condition
// ---------------------------------------------------------------------------

/**
 * Minimum rise of the bottom edge per frame -- the baseline pressure.
 *
 * GUESS. 0.22 u/frame = 26.4 u/s, comfortably slower than any swing exit, so a
 * competent player outruns it and a stalled one is caught. This is the ONLY
 * thing making a player move early on, so it must not be zero.
 */
export const SCROLL_MIN = 0.22;

/**
 * How far below the player the bottom edge settles when they are climbing.
 *
 * GUESS. It is the recovery margin: the distance you may fall before the floor
 * catches you. Too small and a normal arc kills you; too large and stalling is
 * free. Also roughly where the player should sit on a portrait screen -- the
 * visible height is a little under twice the track width, so 70 puts them in
 * the upper middle rather than on the bottom edge.
 */
export const CAM_FOLLOW = 70;

// ---------------------------------------------------------------------------
// Anchors
// ---------------------------------------------------------------------------

/**
 * Vertical spacing between anchor bands.
 *
 * GUESS, sized against the ballistics above: a mid-radius release rises ~57
 * units, so 40 puts roughly one anchor inside a good arc. Raising it is the
 * difficulty axis the brief nominates (scarcity), and unlike speed it scales
 * without bound.
 */
export const ANCHOR_SPACING = 40;

/**
 * Where the first anchor sits, relative to the player's start.
 *
 * MUST BE INSIDE LATCH_RANGE OF START_Y, and that is not a preference. At 40,
 * with a reach of 34, the opening anchor was unreachable from the spawn: the
 * player fell and died in 102 frames having never latched once, in every seed.
 * The brief asks for an opening with one generous anchor; this is the constant
 * that delivers it, and verify:determinism asserts a fixture actually swings so
 * the regression cannot come back quietly.
 */
export const ANCHOR_Y0 = 26;

/**
 * Lateral band anchors are drawn from.
 *
 * Inset from the track edges so a full swing at LATCH_RANGE does not spend most
 * of its arc clamped against a wall.
 */
export const ANCHOR_X_MIN = 18;
export const ANCHOR_X_MAX = 82;

// ---------------------------------------------------------------------------
// The player's start
// ---------------------------------------------------------------------------

/*
 * You are launched into the level rather than dropped into it. START_VY is
 * upward, so the first second is a rise into reach of the opening anchor
 * instead of a scramble, which is what "one generous anchor" has to mean.
 */
export const START_X = 50;
export const START_Y = 0;
export const START_VX = 0;
export const START_VY = 0.30;

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

/**
 * Score per unit of distance.
 *
 * GUESS. Distance is the base so a cautious run scores what it covered; graze
 * and arc bonuses are not implemented yet and land at M2, which is where the
 * greed-saturation gate lives.
 */
export const SCORE_DISTANCE_WEIGHT = 0.31;

// ---------------------------------------------------------------------------
// Replay limits
// ---------------------------------------------------------------------------

export const LIMITS = {
  /** 5 minutes at 120 Hz. A run longer than this is a bug or a bot. */
  maxFrames: 36000,
  /** Press+release pairs. ~13/s sustained for the whole budget is well past human. */
  maxEvents: 4000,
} as const;
