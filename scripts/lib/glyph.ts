import { concatPoints } from "@/lib/morph/concat";
import type { GlyphContour, GlyphData } from "@/lib/morph/glyph";
import { normalize } from "@/lib/morph/normalize";
import { resample } from "@/lib/morph/resample";
import { sampleContour, splitContours, unionContours } from "./contours";

/** Keeps the JSON small and its diffs readable. */
export const GLYPH_DECIMAL_PLACES = 4;

const roundTo = (value: number, decimalPlaces: number) => {
  const scale = 10 ** decimalPlaces;
  // −0 === 0, so this swaps −0 (from flipping or rounding a tiny negative)
  // for a plain 0.
  const rounded = Math.round(value * scale) / scale;
  return rounded === 0 ? 0 : rounded;
};

/**
 * Turns sampled points into what the JSON stores: a plain array with Y
 * flipped from SVG's (down) to three.js's (up), every value rounded. This is
 * the one flip in the whole pipeline.
 *
 * A Y of 0 comes out as 0, not −0, so results compare equal in tests.
 *
 * @param points `[x0, y0, z0, x1, y1, z1, ...]`, Y down.
 * @param decimalPlaces How many decimal places to keep: a whole number, 0 or
 * more.
 * @returns A new plain array; `points` is untouched.
 * @throws {RangeError} When `points`' length is not a multiple of 3, or
 * `decimalPlaces` is not a whole number of 0 or more.
 */
export const toJsonPoints = (
  points: Float32Array,
  decimalPlaces: number,
): number[] => {
  if (points.length % 3 !== 0) {
    throw new RangeError(
      `toJsonPoints: length must be a multiple of 3, got ${points.length}`,
    );
  }

  if (!Number.isInteger(decimalPlaces) || decimalPlaces < 0) {
    throw new RangeError(
      `toJsonPoints: decimalPlaces must be a whole number of 0 or more, got ${decimalPlaces}`,
    );
  }

  // Flip, then round: the stored value is the rounded Y-up one.
  return Array.from(points, (value, index) =>
    roundTo(index % 3 === 1 ? -value : value, decimalPlaces),
  );
};

export type GlyphOptions = {
  /** What the word says, passed through to the result. */
  text: string;
  /** The longest gap between sampled points, in the paths' own units. */
  sampleSpacing: number;
  /** How many points the line is resampled to. */
  pointCount: number;
};

/**
 * Runs a word's outlines through the shared pipeline: split each path into
 * contours, sample them, merge the overlapping ones, sort them right to left
 * by where they sit, join them into one open line, resample, normalise, then
 * flip Y and round with `toJsonPoints`.
 *
 * Every number in the result, `contours` included, is rounded to
 * `GLYPH_DECIMAL_PLACES`.
 *
 * @param paths One SVG `d` per glyph or path, Y down, in any order.
 * @returns The data to write as JSON.
 * @throws {RangeError} When the paths hold no contours, or the spacing or the
 * point count is out of range.
 */
export const buildGlyph = (
  paths: readonly string[],
  { text, sampleSpacing, pointCount }: GlyphOptions,
): GlyphData => {
  const contours = paths.flatMap((d) => splitContours(d));

  // Checked before sampling: Clipper would turn nothing into nothing, and the
  // error would only surface later as a puzzling one from `resample`.
  if (contours.length === 0) {
    throw new RangeError("buildGlyph: the paths hold no contours");
  }

  // Right to left by where each contour actually sits, not by glyph order:
  // a dot may be its own glyph, listed anywhere.
  const sampledContours = unionContours(
    contours.map((contour) => sampleContour(contour, sampleSpacing)),
  ).sort((a, b) => b.centerX - a.centerX);

  const {
    points: joinedPoints,
    starts,
    ends,
  } = concatPoints(sampledContours.map(({ points }) => points));

  const { points: resampledPoints, sourceT } = resample(
    joinedPoints,
    pointCount,
    { closed: false },
  );

  // `ends` is exclusive, so a contour's last vertex is one before it.
  const glyphContours: GlyphContour[] = starts.map((start, index) => ({
    start: roundTo(sourceT[start], GLYPH_DECIMAL_PLACES),
    end: roundTo(sourceT[ends[index] - 1], GLYPH_DECIMAL_PLACES),
  }));

  return {
    text,
    pointCount,
    contours: glyphContours,
    points: toJsonPoints(normalize(resampledPoints), GLYPH_DECIMAL_PLACES),
  };
};
