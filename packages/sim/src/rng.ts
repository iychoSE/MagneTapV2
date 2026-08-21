/** mulberry32 -- small, fast, and identical on every JS engine (integer ops only). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next(): number {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a over a string -> uint32. Used to turn a date into a daily seed. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * The seed every player in the world shares on a given UTC date.
 *
 * The namespace is part of the hash, so changing it regenerates every daily
 * track ever produced and orphans every daily leaderboard entry. It was renamed
 * with the game because nothing has shipped yet -- after launch this string is
 * frozen forever, whatever the game is called.
 */
export function dailySeed(isoDate: string): number {
  return hashString(`magnetap2:v0-dev:${isoDate}`);
}
