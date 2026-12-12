import type { DotLine } from "@/lib/globe/dots";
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
 * Samarkand's {8/3} star, `POINT_COUNT` points, on the unit sphere. Shared by
 * the line and the dots, so both sit in the same place; never written to.
 */
const STAR_POINTS = normalize(
  resample(closeLoop(starPolygon(8, 3)), POINT_COUNT, { closed: false }).points,
);

/** The star as the line the dots gather onto: all of its points count. */
const STAR_LINE: DotLine = { points: STAR_POINTS, count: POINT_COUNT };

export { STAR_LINE, STAR_POINTS };
