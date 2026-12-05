import dihli from "@/data/glyphs/dihli.json";
import { POINT_COUNT } from "@/lib/morph/constants";
import { normalize } from "@/lib/morph/normalize";
import { resample } from "@/lib/morph/resample";
import { starPolygon } from "@/lib/shapes/star";

/** A stretch of the line, as fractions of its arc length. */
export type Range = { start: number; end: number };

/** دهلي from the production build, Y-up and normalised. */
export const GLYPH_POINTS = new Float32Array(dihli.points);

/** From where each contour ends to where the next one starts. */
export const GLYPH_JUMPS: Range[] = dihli.contours
  .slice(1)
  .map((contour, index) => ({
    start: dihli.contours[index].end,
    end: contour.start,
  }));

/** The star {8/3} at the same size, drawn over the word to see where they cross. */
export const STAR_POINTS = normalize(
  resample(starPolygon(8, 3), POINT_COUNT, { closed: true }).points,
);
