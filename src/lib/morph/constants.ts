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
