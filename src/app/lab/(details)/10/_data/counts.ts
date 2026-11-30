/**
 * The point counts the script writes and the demo compares. One of them
 * becomes `POINT_COUNT` in `src/lib/morph/constants.ts` once this unit is done.
 */
export const POINT_COUNTS = [1024, 2048] as const;

export type PointCount = (typeof POINT_COUNTS)[number];
