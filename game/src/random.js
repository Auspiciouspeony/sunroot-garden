// Sunroot Garden — seeded randomness. One clear job: every random choice
// in the game flows through one of these helpers, so ?seed=N replays the
// same garden. Visual-only effects (clouds, butterflies) use their own
// time-based jitter and never touch this stream.

// mulberry32: a small, fast, well-behaved seeded PRNG.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Roll a probability p (0..1) against the game's stream.
export function chance(rand, p) {
  return rand() < p;
}

// Pick one element of an array with the game's stream.
export function pick(rand, arr) {
  return arr[Math.floor(rand() * arr.length)];
}

// Pick one element, weighting each entry by its weight.
export function pickWeighted(rand, entries) {
  let total = 0;
  for (const e of entries) total += e.weight;
  let roll = rand() * total;
  for (const e of entries) {
    roll -= e.weight;
    if (roll <= 0) return e.value;
  }
  return entries[entries.length - 1].value;
}

// An integer in [min, max] from the game's stream.
export function intBetween(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}
