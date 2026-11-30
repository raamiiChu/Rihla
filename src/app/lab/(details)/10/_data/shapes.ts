import { align } from "@/lib/morph/align";
import { normalize } from "@/lib/morph/normalize";
import { resample } from "@/lib/morph/resample";
import { starPolygon } from "@/lib/shapes/star";
import type { PointCount } from "./counts";
import { GLYPHS, type GlyphKey } from "./glyphs";

/**
 * The star {8/3} at `count` points, through the pipeline in its proper order:
 * resample (closed), normalise, then align to the calligraphy.
 *
 * The star is the one that moves: the calligraphy's order and start were
 * fixed before its contours were joined, while a single closed contour can
 * start anywhere and run either way. `align` picks whichever lines up best
 * with the word, so no start is chosen by hand.
 */
const prepareStar = (glyph: GlyphKey, count: PointCount) =>
  align(
    normalize(resample(starPolygon(8, 3), count, { closed: true }).points),
    GLYPHS[glyph][count].points,
  );

/**
 * The morph's other end, matching each word point for point. Aligned to each
 * word separately, as the best start differs from word to word.
 */
export const STARS: Record<GlyphKey, Record<PointCount, Float32Array>> = {
  dihli: {
    1024: prepareStar("dihli", 1024),
    2048: prepareStar("dihli", 2048),
  },
  "rihla-test": {
    1024: prepareStar("rihla-test", 1024),
    2048: prepareStar("rihla-test", 2048),
  },
};
