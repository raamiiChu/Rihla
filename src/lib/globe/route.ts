import type { Vector3 } from "three";
import { greatCircleArc } from "./arc";

/**
 * The route on the globe: great-circle arcs between each pair of neighbouring
 * `ends` (unit vectors), joined into one line.
 *
 * - Each arc has `segments` segments and is lifted by `greatCircleArc`, so
 *   longer legs rise higher.
 * - The joins are not repeated: the end of one arc is the start of the next,
 *   so n ends give `1 + (n - 1) * segments` points, as `[x0, y0, z0, …]`.
 *   Point `i * segments` is `ends[i]`.
 * - Equal neighbours give a run of the same point, as `greatCircleArc` does;
 *   antipodal neighbours throw its RangeError.
 *
 * At least two ends, or there is no arc to draw: the tuple type rules out
 * fewer at compile time, and a RangeError (with the count) catches it at run
 * time. Built once at load, not every frame, so it returns a new array.
 */
const joinArcs = (
  ends: readonly [Vector3, Vector3, ...Vector3[]],
  segments: number,
  liftPerRadian: number,
): Float32Array => {
  if (ends.length < 2) {
    throw new RangeError(`joinArcs needs at least 2 ends, got ${ends.length}`);
  }

  // The first arc's start, then `segments` new points for every arc.
  const points = new Float32Array((1 + (ends.length - 1) * segments) * 3);

  for (let i = 1; i < ends.length; i++) {
    const arc = greatCircleArc(ends[i - 1], ends[i], segments, liftPerRadian);

    if (i === 1) {
      points.set(arc.subarray(0, 3));
    }
    // Skip the arc's first point: it is the previous arc's last.
    points.set(arc.subarray(3), (1 + (i - 1) * segments) * 3);
  }

  return points;
};

export { joinArcs };
