// A small seeded random source: the same seed deals the same racks, which is what
// makes the screenshot scenes repeatable and the daily rack fair. Built on the
// classic xorshift32 step, wrapped so callers ask for integers and picks, never raw
// floats.

export function createRandom(seed) {
  let state = (seed | 0) || 0x9e3779b9;
  function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }
  return {
    /** A float in [0, 1). */
    next,
    /** An integer in [0, n). */
    int(n) {
      return Math.floor(next() * n);
    },
    /** One element of `items`, uniformly. */
    pick(items) {
      return items[Math.floor(next() * items.length)];
    },
    /** A shuffled copy of `items` (Fisher–Yates). */
    shuffled(items) {
      const copy = items.slice();
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      return copy;
    },
  };
}
