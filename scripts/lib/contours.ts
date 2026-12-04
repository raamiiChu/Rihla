import { FillRule, type PathD, unionD } from "@countertype/clipper2-ts";
import { svgPathProperties } from "svg-path-properties";

/**
 * Splits an SVG path into its contours, one per `M` (moveto): a glyph's body,
 * a detached dot and a hole inside a letter each come out separately, so they
 * can be sorted, given a start and sampled closed one by one.
 *
 * Only absolute commands are supported, which is what fontkit's `toSVG()`
 * writes. A relative `m` would start from wherever the previous contour ended,
 * so the piece would mean something else once split off; rather than guess,
 * it throws.
 *
 * @param d An SVG path's `d`, e.g. `M0 0L1 0L1 1Z M2 2L3 2L3 3Z`.
 * @returns Each contour's own `d`, starting with `M`, trimmed, in the order
 * they appear; an empty array for an empty or blank path.
 * @throws {Error} When the path holds a relative `m`, or does not start with
 * `M`.
 */
export const splitContours = (d: string): string[] => {
  const trimmed = d.trim();

  if (trimmed === "") {
    return [];
  }

  if (!trimmed.startsWith("M")) {
    throw new Error(
      `splitContours: path must start with 'M' got "${trimmed.slice(0, 10)}……`,
    );
  }

  if (trimmed.includes("m")) {
    throw new Error(
      `splitContours: relative 'm' not supported at index ${trimmed.indexOf("m")}`,
    );
  }

  return trimmed.split(/(?=M)/).map((contour) => contour.trim());
};

/** One contour as points, with where it sits, ready to be sorted and joined. */
export type SampledContour = {
  /**
   * `[x0, y0, 0, x1, y1, 0, ...]` in the path's own coordinates (SVG, Y down:
   * no flip here). The last point is back on the first, so the contour is
   * traced all the way round even inside an open line.
   */
  points: Float32Array;
  /** The x of the middle of the points' bounding box, for sorting. */
  centreX: number;
};

/**
 * Samples one closed contour along its length, evenly, using
 * `svg-path-properties`.
 *
 * The number of segments is `ceil(length / spacing)`, so the actual spacing is
 * `length / segments`: never more than `spacing`, and the same all the way
 * round. Points are taken at both ends, `segments + 1` in all: the joined line
 * is open, so nothing else would draw the stretch back to the start.
 *
 * @param d One contour's `d`, as `splitContours` returns it, closed with `Z`.
 * @param spacing The longest gap allowed between points, in the path's units.
 * @throws {RangeError} When `spacing` is not a positive finite number, or the
 * contour has no length.
 */
export const sampleContour = (d: string, spacing: number): SampledContour => {
  if (!Number.isFinite(spacing) || spacing <= 0) {
    throw new RangeError(
      "sampleContour: spacing must be a positive finite number",
    );
  }

  const properties = new svgPathProperties(d);
  const length = properties.getTotalLength();

  if (!(length > 0)) {
    throw new RangeError("sampleContour: contour has no length");
  }

  const segmentCount = Math.ceil(length / spacing);
  const pointCount = segmentCount + 1;
  const points = new Float32Array(pointCount * 3);

  let maxX = -Infinity;
  let minX = Infinity;

  for (let i = 0; i < pointCount; i++) {
    const fraction = i / segmentCount;

    // Only x and y come back, so z is always 0.
    const { x, y } = properties.getPointAtLength(fraction * length);

    points[i * 3] = x;
    points[i * 3 + 1] = y;
    points[i * 3 + 2] = 0;

    maxX = Math.max(maxX, x);
    minX = Math.min(minX, x);
  }

  return { points, centreX: (maxX + minX) / 2 };
};

/** Decimal places Clipper keeps; ample for font units and small SVG canvases alike. */
const UNION_PRECISION = 4;

const toPath = (points: Float32Array): PathD => {
  const path: PathD = [];
  for (let i = 0; i < points.length; i += 3) {
    path.push({ x: points[i], y: points[i + 1] });
  }
  return path;
};

/** Closes the path again and starts it at its rightmost point. */
const toSampledContour = (path: PathD): SampledContour => {
  const start = path.reduce(
    (rightmost, point, index) =>
      point.x > path[rightmost].x ? index : rightmost,
    0,
  );
  const points = new Float32Array((path.length + 1) * 3);
  let minX = Infinity;
  let maxX = -Infinity;

  for (let i = 0; i <= path.length; i++) {
    const { x, y } = path[(start + i) % path.length];
    points[i * 3] = x;
    points[i * 3 + 1] = y;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
  }

  return { points, centreX: (minX + maxX) / 2 };
};

/**
 * Merges overlapping contours into the outline of their union, as the filled
 * glyphs would look. Joined letters overlap at the joins, and traced as
 * outlines the overlaps show as stray lines inside the word.
 *
 * Nonzero, as fonts fill: a hole runs the other way round and stays a hole.
 *
 * @returns New contours, each closed and starting at its rightmost point, in
 * no particular order.
 */
export const unionContours = (
  contours: readonly SampledContour[],
): SampledContour[] => {
  const paths = contours.map(({ points }) => toPath(points));
  return unionD(paths, [], FillRule.NonZero, UNION_PRECISION).map(
    toSampledContour,
  );
};
