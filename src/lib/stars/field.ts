import { createRandom } from "@/lib/random";

/** Where the stars are on the screen, and how big. */
export type StarField = {
  /** `[x, y, 0, …]` in clip space, −1 to 1 on both axes. */
  positions: Float32Array;
  /** Per star, its diameter in CSS pixels. */
  sizes: Float32Array;
  /** Per star, 0–1, mostly low: a few stars stand out, most stay faint. */
  brightness: Float32Array;
  /** Per star, 0–1: where it falls between the warm and cool ends. */
  tints: Float32Array;
};

/**
 * Scatters `count` stars evenly over the screen, each `minSize`–`maxSize`
 * pixels across, each with its own brightness and tint. Seeded, so the sky is the same on every load.
 *
 * @throws {RangeError} For a `count` that is not a non-negative integer, or
 * sizes that are not 0 < min ≤ max.
 */
export const createStarField = (
  count: number,
  minSize: number,
  maxSize: number,
  seed: number,
): StarField => {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`count must be a non-negative integer, got ${count}`);
  }

  if (!(minSize > 0 && maxSize >= minSize)) {
    throw new RangeError(
      `need 0 < minSize <= maxSize, got ${minSize} and ${maxSize}`,
    );
  }

  const random = createRandom(seed);
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const brightness = new Float32Array(count);
  const tints = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = random() * 2 - 1;
    positions[i * 3 + 1] = random() * 2 - 1;
    sizes[i] = minSize + random() * (maxSize - minSize);
    // Cubed, so the bright ones are few.
    brightness[i] = random() ** 3;
    tints[i] = random();
  }

  return { positions, sizes, brightness, tints };
};
