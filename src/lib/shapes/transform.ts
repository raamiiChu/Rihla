import { assertFinite } from "./assertFinite";
import type { Vec3 } from "./curves";

export type TransformOptions = {
  /** One factor for every axis, or one per axis. Default 1. */
  scale?: number | Vec3;
  /** Added after scaling. Default [0, 0, 0]. */
  offset?: Vec3;
};

/**
 * Scales then moves every point of `[x0, y0, z0, x1, ...]`, to lay a part out
 * before it joins a `parts` shape: p′ = p × scale + offset. Returns a new
 * array and leaves `points` as it was.
 *
 * @throws {RangeError} When points' length is not a multiple of 3, or a scale
 * or offset is not a finite number.
 */
export const transformPoints = (
  points: Float32Array,
  { scale = 1, offset = [0, 0, 0] }: TransformOptions,
): Float32Array => {
  if (points.length % 3 !== 0) {
    throw new RangeError(
      `transformPoints: length must be a multiple of 3, got ${points.length}`,
    );
  }

  // One shape for both forms, so the loop needs no branch.
  const factors: Vec3 =
    typeof scale === "number" ? [scale, scale, scale] : scale;

  for (let axis = 0; axis < 3; axis++) {
    assertFinite(
      factors[axis],
      `transformPoints: scale on axis ${axis} must be a finite number`,
    );
    assertFinite(
      offset[axis],
      `transformPoints: offset on axis ${axis} must be a finite number`,
    );
  }

  const result = new Float32Array(points.length);
  for (let i = 0; i < points.length; i++) {
    const axis = i % 3;
    result[i] = points[i] * factors[axis] + offset[axis];
  }

  return result;
};
