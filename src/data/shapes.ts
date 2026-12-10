import { POINT_COUNT } from "@/lib/morph/constants";
import type { GlyphData } from "@/lib/morph/glyph";
import {
  CURVE_OVERSAMPLING,
  type PreparedShape,
  prepareShape,
  type ShapeSource,
} from "@/lib/morph/prepare";
import {
  archimedeanSpiral,
  circle,
  cubicBezierPath,
  functionGraph,
  lineSegment,
  type ParametricCurve,
  quadraticBezier,
  sampleCurve,
} from "@/lib/shapes/curves";
import { layeredStar } from "@/lib/shapes/star";
import { type TransformOptions, transformPoints } from "@/lib/shapes/transform";
import dihli from "./glyphs/dihli.json";
import type { StationId } from "./timeline";

// The maldives, quanzhou and timbuktu shapes follow the design draft's
// storyboard, in its coordinates; `normalize` rescales them.

/** As dense as `prepareShape` samples a whole curve. */
const PART_VERTEX_COUNT = POINT_COUNT * CURVE_OVERSAMPLING;

/**
 * One part of a `parts` shape: sampled open, so a closed outline repeats its
 * first point at the end, then moved into place.
 */
const part = (
  curve: ParametricCurve,
  transform: TransformOptions = {},
): Float32Array =>
  transformPoints(
    sampleCurve(curve, PART_VERTEX_COUNT, { closed: false }),
    transform,
  );

/**
 * A junk sail one unit wide and tall, its foot from (0, 0) to (1, 0): the
 * luff leans in a little, the leech bulges out.
 */
const SAIL_LUFF_LEAN = 0.1;
const SAIL_LEECH = quadraticBezier([0.95, 0.86, 0], [1.25, 0.4, 0], [1, 0, 0]);

const SAIL_OUTLINE = cubicBezierPath([
  lineSegment([0, 0, 0], [SAIL_LUFF_LEAN, 1, 0]),
  quadraticBezier([SAIL_LUFF_LEAN, 1, 0], [0.5, 1.04, 0], [0.95, 0.86, 0]),
  SAIL_LEECH,
  lineSegment([1, 0, 0], [0, 0, 0]),
]);

/**
 * Where the leech crosses height y. Its y only falls from head to foot, so
 * halving the interval finds it.
 */
const leechXAt = (y: number): number => {
  const leech = cubicBezierPath([SAIL_LEECH]);
  let low = 0;
  let high = 1;
  for (let i = 0; i < 32; i++) {
    const middle = (low + high) / 2;
    if (leech(middle)[1] > y) {
      low = middle;
    } else {
      high = middle;
    }
  }
  return leech((low + high) / 2)[0];
};

/**
 * The bamboo battens as one zigzag, foot up. Each end sits on the outline,
 * so the links between them run along the luff and the leech.
 */
const SAIL_BATTENS = (() => {
  const points: number[] = [];
  for (let j = 1; j <= 5; j++) {
    const y = j / 6;
    const luff = SAIL_LUFF_LEAN * y;
    const leech = leechXAt(y);
    const ends = j % 2 === 1 ? [luff, leech] : [leech, luff];
    for (const x of ends) {
      points.push(x, y, 0);
    }
  }
  return new Float32Array(points);
})();

const SAIL_FOOT_Y = -0.45;

/** One sail and its battens, its foot at x and sail foot height. */
const sail = (x: number, width: number, height: number): Float32Array[] => {
  const transform: TransformOptions = {
    scale: [width, height, 1],
    offset: [x, SAIL_FOOT_Y, 0],
  };
  return [
    part(SAIL_OUTLINE, transform),
    transformPoints(SAIL_BATTENS, transform),
  ];
};

/**
 * Each station's morph target, by id. The parameters start from the previews
 * on /lab/shapes; tune them there and copy the call back here.
 *
 * `null` means the station has no shape on purpose: Tangier is the globe, and
 * Fez waits for the *Rihla* calligraphy.
 */
export const STATION_SHAPE_SOURCES: Record<StationId, ShapeSource | null> = {
  tangier: null,
  mecca: {
    kind: "curve",
    curve: archimedeanSpiral({ turns: 3, innerRadius: 0.2 }),
    closed: false,
  },
  samarkand: {
    kind: "parts",
    parts: layeredStar([
      { n: 8, k: 3, radius: 1, rotation: 0 },
      { n: 8, k: 3, radius: 0.55, rotation: 0.39 },
    ]),
  },
  delhi: {
    kind: "glyph",
    glyph: dihli satisfies GlyphData,
  },
  maldives: {
    kind: "parts",
    // Two low waves, the second back from the right. The islands come as
    // points later.
    parts: [
      part(
        functionGraph(
          -1.2,
          1.2,
          (x) => -0.2 + 0.11 * Math.sin(x * 7) + 0.05 * Math.sin(x * 17 + 1),
        ),
      ),
      part(
        functionGraph(
          1.2,
          -1.2,
          (x) => -0.55 + 0.09 * Math.sin(x * 6 + 2) + 0.04 * Math.sin(x * 15),
        ),
      ),
    ],
  },
  quanzhou: {
    kind: "parts",
    // The hull from bow to stern, then three sails from the stern forward,
    // the mainsail tallest.
    parts: [
      part(
        cubicBezierPath([
          quadraticBezier([1.15, -0.42, 0], [0, -1.05, 0], [-1.1, -0.5, 0]),
        ]),
      ),
      ...sail(-0.86, 0.48, 1.05),
      ...sail(-0.25, 0.62, 1.4),
      ...sail(0.5, 0.46, 0.95),
    ],
  },
  timbuktu: {
    kind: "parts",
    // The setting sun, then three dunes from far to near, each running back
    // the way the last one came.
    parts: [
      part(circle({ radius: 0.17 }), { offset: [0.62, 0.62, 0] }),
      part(
        functionGraph(
          1.2,
          -1.2,
          (x) =>
            0.05 + 0.2 * Math.sin(x * 2.6 + 0.4) + 0.06 * Math.sin(x * 6.1),
        ),
      ),
      part(
        functionGraph(
          -1.2,
          1.2,
          (x) =>
            -0.3 + 0.16 * Math.sin(x * 3.3 + 2.1) + 0.05 * Math.sin(x * 7.4),
        ),
      ),
      part(
        functionGraph(
          1.2,
          -1.2,
          (x) =>
            -0.62 + 0.12 * Math.sin(x * 4.1 + 0.9) + 0.04 * Math.sin(x * 9.2),
        ),
      ),
    ],
  },
  fez: null,
};

/** Every station's shape, prepared once at load. */
export const STATION_SHAPES = Object.fromEntries(
  Object.entries(STATION_SHAPE_SOURCES).map(([id, source]) => [
    id,
    source && prepareShape(source, POINT_COUNT),
  ]),
) as Record<StationId, PreparedShape | null>;
