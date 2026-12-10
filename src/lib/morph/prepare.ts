import { type ParametricCurve, sampleCurve } from "@/lib/shapes/curves";
import { concatPoints } from "./concat";
import type { GlyphData } from "./glyph";
import { normalize } from "./normalize";
import { resample } from "./resample";

/** A stretch of a line, as fractions of its arc length from 0 to 1. */
export type ArcRange = { start: number; end: number };

/**
 * Where a station's shape comes from. Each kind takes a different route to
 * the same `PreparedShape`:
 *
 * - `curve`: a maths curve, sampled densely, then resampled.
 * - `parts`: runs of points joined into one open line (a layered star).
 * - `glyph`: calligraphy the build script has already resampled and
 *   normalised, used as it comes when the point count matches.
 */
export type ShapeSource =
  | { kind: "curve"; curve: ParametricCurve; closed: boolean }
  | { kind: "parts"; parts: readonly Float32Array[] }
  | { kind: "glyph"; glyph: GlyphData };

/** Any shape, ready to morph: the one format the line component sees. */
export type PreparedShape = {
  /** `pointCount` points, `[x0, y0, z0, ...]`, centred and scaled by `normalize`. */
  points: Float32Array;
  /** Whether the line should also draw from the last point back to the first. */
  closed: boolean;
  /** The jumps between parts, in order, to be dimmed when drawn. */
  jumps: ArcRange[];
};

/**
 * How many times denser than `pointCount` a curve is sampled before
 * `resample`: the denser the polyline, the closer it follows the curve, so
 * resampling does not cut corners into it.
 */
export const CURVE_OVERSAMPLING = 4;

/**
 * The jumps between consecutive ranges: from where each one ends to where
 * the next starts. One range, or none, has no jumps.
 */
export const toJumps = (ranges: readonly ArcRange[]): ArcRange[] => {
  return ranges.slice(1).map((range, index) => ({
    start: ranges[index].end,
    end: range.start,
  }));
};

/**
 * Turns any shape source into a `PreparedShape` of `pointCount` points. Does
 * not align it: what it should line up with is decided where the morph is
 * drawn.
 *
 * - `curve`: `sampleCurve` at `pointCount × CURVE_OVERSAMPLING` vertices,
 *   `resample` to `pointCount` (closed as the source says), `normalize`. No
 *   jumps.
 * - `parts`: `concatPoints`, `resample` as an open line, `normalize`. One jump
 *   between each pair of neighbouring parts, from `sourceT` at the last
 *   vertex of one to `sourceT` at the first vertex of the next.
 * - `glyph`: its points as they are, open, with jumps from its contours;
 *   resampled and normalised first when built for another point count (a
 *   station's shape shares `POINT_COUNT` with its lead-in).
 *
 * @throws {RangeError} When `parts` is empty or holds an empty part.
 */
export const prepareShape = (
  source: ShapeSource,
  pointCount: number,
): PreparedShape => {
  switch (source.kind) {
    case "curve": {
      const { curve, closed } = source;
      const curvePoints = sampleCurve(curve, pointCount * CURVE_OVERSAMPLING, {
        closed,
      });
      const { points: resampledPoints } = resample(curvePoints, pointCount, {
        closed,
      });
      const normalizedPoints = normalize(resampledPoints);

      return {
        points: normalizedPoints,
        closed,
        jumps: [],
      };
    }
    case "parts": {
      const { parts } = source;

      if (parts.length === 0) {
        throw new RangeError("prepareShape: parts is empty");
      }

      const indexOfEmptyPart = parts.findIndex((part) => part.length === 0);
      if (indexOfEmptyPart !== -1) {
        throw new RangeError(
          `prepareShape: parts contains an empty part at index ${indexOfEmptyPart}`,
        );
      }

      const { points: concatenatedPoints, starts, ends } = concatPoints(parts);
      const { points: resampledPoints, sourceT } = resample(
        concatenatedPoints,
        pointCount,
        { closed: false },
      );
      const normalizedPoints = normalize(resampledPoints);

      const partRanges = starts.map((start, index) => ({
        start: sourceT[start],
        end: sourceT[ends[index] - 1],
      }));

      return {
        points: normalizedPoints,
        closed: false,
        jumps: toJumps(partRanges),
      };
    }
    case "glyph": {
      const { contours, points, pointCount: glyphPointCount } = source.glyph;
      const jumps = toJumps(contours);

      if (glyphPointCount === pointCount) {
        return { points: new Float32Array(points), closed: false, jumps };
      }

      // The glyph's points are evenly spaced, so its contours' arc fractions
      // still hold after resampling.
      const { points: resampledPoints } = resample(
        new Float32Array(points),
        pointCount,
        { closed: false },
      );

      return { points: normalize(resampledPoints), closed: false, jumps };
    }
  }
};
