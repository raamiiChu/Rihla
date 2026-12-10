/**
 * How many points every shape is resampled to, so any two can be morphed
 * point for point.
 *
 * Measured in lab unit 10 with دهلي: at 1024 the calligraphy's corners and
 * dots wear away; 2048 keeps the curves smooth. Calligraphy needs the most
 * detail of any shape, so it sets the count for all of them.
 *
 * Changing it means rerunning `pnpm build:data`: the glyph JSON is resampled
 * to this count at build time.
 *
 * Still to measure on a phone (unit 16): `align` on a closed shape is O(N²),
 * so 2048 is four times the work of 1024. It runs once, at set-up.
 */
export const POINT_COUNT = 2048;

/**
 * The share of a station's points that go to its lead-in, the stretch of line
 * from below the camera into the shape. Fixed by count, not by length, so the
 * shape keeps the same detail however long the lead-in is drawn.
 */
export const LEAD_IN_FRACTION = 0.1;

/**
 * The share of the lead-in's length, at the end where it meets the shape,
 * that fades out: full strength before it, nothing by the join, so the shape
 * shows no seam.
 */
export const LEAD_IN_FADE_FRACTION = 0.2;
