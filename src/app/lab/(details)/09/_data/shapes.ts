import { align } from "@/lib/morph/align";
import { normalize } from "@/lib/morph/normalize";
import { resample } from "@/lib/morph/resample";
import { starPolygon } from "@/lib/shapes/star";

export const POINT_COUNT = 512;

/**
 * Through the whole pipeline in its proper order: resample, normalise, then
 * align the circle to the star, so the morph neither twists nor flips.
 */
const prepare = (points: Float32Array) =>
  normalize(resample(points, POINT_COUNT, { closed: true }).points);

const STAR = prepare(starPolygon(8, 3));
const CIRCLE = align(prepare(starPolygon(POINT_COUNT, 1)), STAR);

export const SHAPES = { CIRCLE, STAR };
