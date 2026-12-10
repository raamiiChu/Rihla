import { Vector3 } from "three";

const ANTIPODAL_EPSILON = 1e-6;

/**
 * Points along the great circle from `from` to `to` (both unit vectors),
 * raised off the sphere by `1 + h·sin(πt)` with `h = liftPerRadian · θ`, so
 * longer arcs rise higher and both ends sit on the surface.
 *
 * Returns `segments + 1` points as `[x0, y0, z0, …]`: the first is `from`,
 * the last is `to`. Equal points give `segments + 1` copies of `from`;
 * antipodal points throw a RangeError, as no single great circle joins them.
 * Built once per arc, not every frame, so it returns a new array.
 */
const greatCircleArc = (
  from: Vector3,
  to: Vector3,
  segments: number,
  liftPerRadian: number,
): Float32Array => {
  // angleTo clamps the dot product, so float error cannot make acos NaN.
  const theta = from.angleTo(to);

  if (Math.PI - theta < ANTIPODAL_EPSILON) {
    throw new RangeError(`greatCircleArc: antipodal points (θ = ${theta})`);
  }

  const points = new Float32Array((segments + 1) * 3);
  const sinTheta = Math.sin(theta);
  const point = new Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;

    if (theta === 0) {
      // Equal points: avoid 0 / 0 and repeat from.
      point.copy(from);
    } else {
      point
        .copy(from)
        .multiplyScalar(Math.sin((1 - t) * theta) / sinTheta)
        .addScaledVector(to, Math.sin(t * theta) / sinTheta);
    }

    point.multiplyScalar(1 + liftPerRadian * theta * Math.sin(Math.PI * t));
    point.toArray(points, i * 3);
  }

  return points;
};

export { greatCircleArc };
