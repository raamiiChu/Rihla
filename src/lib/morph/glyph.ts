/**
 * Where one contour of a word lies along its line, as arc-length fractions
 * from 0 to 1. The stretch from one contour's `end` to the next one's
 * `start` is the jump between them.
 */
export type GlyphContour = {
  start: number;
  end: number;
};

/**
 * A word's outline as one line of points, as `scripts/build-glyphs.ts` writes
 * it to `src/data/glyphs/<key>.json`. Ready to use as it is: normalised to the
 * unit sphere, Y up, rounded.
 */
export type GlyphData = {
  /** What it says, without harakat. */
  text: string;
  pointCount: number;
  /** One per contour, right to left as the word reads. */
  contours: GlyphContour[];
  /** `[x0, y0, 0, x1, y1, 0, ...]`, `pointCount` points. */
  points: number[];
};
