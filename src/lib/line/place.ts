import { Vector3 } from "three";
import type { Placement } from "@/lib/camera/placement";

/**
 * Moves a normalised shape into the world: each point is scaled by
 * `placement.scale`, rotated by `placement.quaternion`, then moved by
 * `placement.position`, in that order (the same as an `Object3D`'s matrix).
 * Called once at load per station, so it allocates its result.
 *
 * @param points `[x0, y0, z0, x1, y1, z1, ...]`, as `prepareShape` returns.
 * @returns A new array; `points` and `placement` are untouched.
 * @throws {RangeError} When `points.length` is not a multiple of 3.
 */
export const placePoints = (
  points: Float32Array,
  placement: Placement,
): Float32Array => {
  if (points.length % 3 !== 0) {
    throw new RangeError(
      `placePoints: points.length must be a multiple of 3, got ${points.length}`,
    );
  }

  const tempPoint = new Vector3();
  const result = new Float32Array(points.length);
  const { scale, quaternion, position } = placement;

  for (let i = 0; i < points.length; i += 3) {
    tempPoint
      .fromArray(points, i)
      .multiplyScalar(scale)
      .applyQuaternion(quaternion)
      .add(position)
      .toArray(result, i);
  }

  return result;
};
