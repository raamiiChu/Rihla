/** Where each land dot goes when the globe breaks up, and when it goes. */
export type Scatter = {
  /** Per dot, `[x, y, z, …]`: how far it drifts at full scatter, in globe radii. */
  offsets: Float32Array;
  /** Per dot, 0–1: how late in the scatter it starts to move. */
  delays: Float32Array;
};

// mulberry32: a small seeded generator, so the scatter is the same every load.
const createRandom = (seed: number) => {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * Lays out a scatter for `count` dots: a random direction and a distance of
 * `minDistance`–`maxDistance` globe radii for each, and a random delay.
 * Seeded, so the same call always gives the same scatter.
 *
 * @throws {RangeError} For a `count` that is not a non-negative integer, or
 * distances that are not 0 ≤ min ≤ max.
 */
export const createScatter = (
  count: number,
  minDistance: number,
  maxDistance: number,
  seed: number,
): Scatter => {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`count must be a non-negative integer, got ${count}`);
  }

  if (!(minDistance >= 0 && maxDistance >= minDistance)) {
    throw new RangeError(
      `need 0 <= minDistance <= maxDistance, got ${minDistance} and ${maxDistance}`,
    );
  }

  const random = createRandom(seed);
  const offsets = new Float32Array(count * 3);
  const delays = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    // A uniform direction on the sphere.
    const z = random() * 2 - 1;
    const angle = random() * Math.PI * 2;
    const ring = Math.sqrt(1 - z * z);
    const distance = minDistance + random() * (maxDistance - minDistance);

    offsets[i * 3] = Math.cos(angle) * ring * distance;
    offsets[i * 3 + 1] = Math.sin(angle) * ring * distance;
    offsets[i * 3 + 2] = z * distance;
    delays[i] = random();
  }

  return { offsets, delays };
};

/** How far into its drift a dot with `delay` is when the scatter is at `amount`, 0–1. */
const getDrift = (amount: number, delay: number): number => {
  // A dot starts at `delay × 0.6` of the scatter and takes 0.4 to arrive.
  const x = Math.min(1, Math.max(0, (amount - delay * 0.6) / 0.4));

  return x * x * (3 - 2 * x);
};

/**
 * Writes `base` moved by the scatter at `amount` (0 = whole globe, 1 = every
 * dot gone to its place) into `out`. `base` and `out` are `[x, y, z, …]` of
 * the same length. Runs every frame while the globe breaks up, so it writes
 * into `out` and allocates nothing.
 */
export const applyScatter = (
  base: Float32Array,
  scatter: Scatter,
  amount: number,
  out: Float32Array,
): Float32Array => {
  const count = base.length / 3;
  for (let i = 0; i < count; i++) {
    const drift = getDrift(amount, scatter.delays[i]);
    for (let k = 0; k < 3; k++) {
      out[i * 3 + k] = base[i * 3 + k] + scatter.offsets[i * 3 + k] * drift;
    }
  }

  return out;
};
