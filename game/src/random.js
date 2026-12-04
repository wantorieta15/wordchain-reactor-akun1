// A small seeded random number generator (mulberry32): the same seed always
// gives the same stream, so a round and its screenshots are repeatable.
// The simulation never touches Math.random, Date.now or performance.now.
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [0, n) from a seeded stream. */
export function randomInt(random, n) {
  return Math.floor(random() * n);
}

/** One element of `list`, picked by a seeded stream. */
export function randomPick(random, list) {
  return list[randomInt(random, list.length)];
}
