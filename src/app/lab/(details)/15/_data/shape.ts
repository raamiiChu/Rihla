import { POINT_COUNT } from "@/lib/morph/constants";
import { normalize } from "@/lib/morph/normalize";
import { resample } from "@/lib/morph/resample";
import { starPolygon } from "@/lib/shapes/star";

/** Repeats the first vertex at the end, so an open line meets itself. */
const closeLoop = (points: Float32Array) => {
  const closed = new Float32Array(points.length + 3);
  closed.set(points);
  closed.set(points.subarray(0, 3), points.length);
  return closed;
};

/**
 * Samarkand's {8/3} star, `POINT_COUNT` points. Shared by the line and the
 * points, so both sit in the same place; never written to.
 */
const STAR_POINTS = normalize(
  resample(closeLoop(starPolygon(8, 3)), POINT_COUNT, { closed: false }).points,
);

export { STAR_POINTS };
