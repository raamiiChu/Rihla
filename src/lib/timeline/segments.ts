import { MathUtils } from "three";

/**
 * Where a local progress falls among weighted segments: which segment, and
 * how far through it. Written into `out` rather than returned new, since it
 * runs every frame.
 */
export type SegmentPosition = {
  /** The segment holding `t`, from 0. */
  index: number;
  /** How far through that segment, 0–1. */
  t: number;
};

export const createSegmentPosition = (): SegmentPosition => ({
  index: 0,
  t: 0,
});

/**
 * Finds the segment holding `t` (0–1) among segments sized by relative
 * `weights`. Segments are half-open, [start, end), so a boundary belongs to
 * the next segment, and t = 1 falls in the last one. Writes into `out` and
 * returns it.
 *
 * - A zero-weight segment has no inside: `t` passes over it, and it is only
 *   reported, as finished (t = 1), when it comes last and `t` is 1.
 * - Every weight 0: everything happens at once, so always the last segment,
 *   finished.
 * - `t` outside 0–1 is clamped.
 * - Throws a `RangeError` on an empty array or a negative or non-finite
 *   weight.
 */
export const getSegmentPosition = (
  weights: readonly number[],
  t: number,
  out: SegmentPosition,
): SegmentPosition => {
  if (weights.length === 0) {
    throw new RangeError("Weights array must not be empty");
  }

  const isInvalidWeight = (weight: number) =>
    weight < 0 || !Number.isFinite(weight);
  const invalidIndex = weights.findIndex(isInvalidWeight);
  if (invalidIndex !== -1) {
    throw new RangeError(
      `Weights must be non-negative and finite. Index: ${invalidIndex}; Value: ${weights[invalidIndex]}`,
    );
  }

  if (weights.every((weight) => weight === 0)) {
    out.index = weights.length - 1;
    out.t = 1;
    return out;
  }

  const totalWeight = weights.reduce((acc, weight) => acc + weight, 0);

  let remaining = totalWeight * MathUtils.clamp(t, 0, 1);
  for (let i = 0; i < weights.length; i++) {
    if (remaining < weights[i]) {
      out.index = i;
      out.t = remaining / weights[i];
      return out;
    }
    remaining -= weights[i];
  }

  out.index = weights.length - 1;
  out.t = 1;

  return out;
};
