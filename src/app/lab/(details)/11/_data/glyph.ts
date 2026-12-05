import dihli from "@/data/glyphs/dihli.json";

/** A stretch of the line, as fractions of its arc length. */
type Range = { start: number; end: number };

/** From where each contour ends to where the next one starts. */
const toJumps = (contours: Range[]): Range[] =>
  contours.slice(1).map((contour, index) => ({
    start: contours[index].end,
    end: contour.start,
  }));

/**
 * دهلي as the production build writes it, at `POINT_COUNT`, Y-up and
 * normalised, used as it comes. One open line: N points, N − 1 segments.
 */
export const GLYPH = {
  text: dihli.text,
  points: new Float32Array(dihli.points),
  jumps: toJumps(dihli.contours),
};
