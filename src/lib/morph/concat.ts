type ConcatResult = {
  /** Every part's points in turn, `[x0, y0, z0, x1, y1, z1, ...]`. */
  points: Float32Array;
  /**
   * The vertex index (not float index) where each part begins in `points`,
   * one per part. Lost once the parts are joined, so it is kept here: with
   * `resample`'s `sourceT`, it finds where each jump between parts lands, to
   * dim the jumps later.
   */
  starts: number[];
  /** Where each part ends, exclusive like `slice`: an empty part's end is its start. */
  ends: number[];
};

/**
 * Joins several runs of points into one line, in the order given. Nothing is
 * added between parts: the last point of one and the first of the next make
 * the jump between them, which is part of the design.
 *
 * Used for multi-part shapes: a word's contours, a star pattern's layers.
 *
 * @param parts Each `[x0, y0, z0, ...]`; may be empty.
 * @returns A new array; `parts` are untouched.
 * @throws {RangeError} When a part's length is not a multiple of 3.
 */
export const concatPoints = (parts: readonly Float32Array[]): ConcatResult => {
  const brokenPart = parts.findIndex((part) => part.length % 3 !== 0);
  if (brokenPart !== -1) {
    throw new RangeError(
      `concatPoints: part ${brokenPart} has ${parts[brokenPart].length} floats, not a multiple of 3`,
    );
  }

  const floatCount = parts.reduce((total, part) => total + part.length, 0);

  const points = new Float32Array(floatCount);
  const starts: number[] = [];
  const ends: number[] = [];

  // In floats; every part is whole points, so it always divides by 3.
  let offset = 0;
  for (const part of parts) {
    starts.push(offset / 3);
    points.set(part, offset);
    offset += part.length;
    ends.push(offset / 3);
  }

  return { points, starts, ends };
};
