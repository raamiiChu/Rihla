import { concatPoints } from "@/lib/morph/concat";
import { POINT_COUNT } from "@/lib/morph/constants";
import type { GlyphData } from "@/lib/morph/glyph";
import {
  type LeadInOptions,
  type LedInShape,
  prepareShapeWithLeadIn,
} from "@/lib/morph/leadIn";
import { getNormalization } from "@/lib/morph/normalize";
import {
  CURVE_OVERSAMPLING,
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
import rihla from "./glyphs/rihla.json";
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

/** Two low waves, the second back from the right. */
const MALDIVES_WAVES: Float32Array[] = [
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
];

/**
 * The islands, as the design draft has them: `[x, y, radius]` in the waves'
 * own coordinates, y up.
 */
const MALDIVES_ISLANDS = [
  [-0.62, 0.38, 0.07],
  [-0.1, 0.56, 0.045],
  [0.42, 0.34, 0.09],
  [0.86, 0.58, 0.04],
  [-0.95, 0.62, 0.03],
  [0.15, 0.78, 0.03],
] as const;

/** Dots that sit beside a station's line and light with it. */
export type ShapeDots = {
  /** Centres in the shape's normalised coordinates, `[x, y, z, …]`. */
  points: Float32Array;
  /** Each dot's radius, in the same units. */
  radii: Float32Array;
};

/**
 * Moves `[x, y, radius]` dots by the normalisation the line's `parts` went
 * through, so they keep their place against it.
 */
const normalizeDots = (
  dots: readonly (readonly [number, number, number])[],
  parts: readonly Float32Array[],
): ShapeDots => {
  const { center, scale } = getNormalization(concatPoints(parts).points);

  return {
    points: new Float32Array(
      dots.flatMap(([x, y]) => [
        (x - center[0]) * scale,
        (y - center[1]) * scale,
        (0 - center[2]) * scale,
      ]),
    ),
    radii: new Float32Array(dots.map(([, , radius]) => radius * scale)),
  };
};

/**
 * Stations with dots beside the line, by id. Where the line lights, they light.
 */
export const STATION_SHAPE_DOTS: Partial<Record<StationId, ShapeDots>> = {
  maldives: normalizeDots(MALDIVES_ISLANDS, MALDIVES_WAVES),
};

/**
 * Each station's morph target, by id. The parameters start from the previews
 * on /lab/shapes; tune them there and copy the call back here.
 *
 * The lead-in picks where each line starts (see `prepareShapeWithLeadIn`):
 * the order here only matters among the parts it does not move.
 *
 * `null` means the station has no shape on purpose: Tangier is the globe.
 */
export const STATION_SHAPE_SOURCES: Record<StationId, ShapeSource | null> = {
  tangier: null,
  mecca: {
    kind: "curve",
    // Three and a half turns end the outer ring at the bottom, the lowest
    // point, so the lead-in joins it there and the line winds inwards.
    curve: archimedeanSpiral({ turns: 3.5, innerRadius: 0.12 }),
    closed: false,
  },
  samarkand: {
    kind: "parts",
    // Three {8/3} layers round a small circle, the middle one turned π/8,
    // half a point's step, so its points sit between the others'.
    parts: [
      ...layeredStar([
        { n: 8, k: 3, radius: 1, rotation: 0 },
        { n: 8, k: 3, radius: 0.64, rotation: Math.PI / 8 },
        { n: 8, k: 3, radius: 0.38, rotation: 0 },
      ]),
      part(circle({ radius: 0.16 })),
    ],
  },
  delhi: {
    kind: "glyph",
    glyph: dihli satisfies GlyphData,
  },
  maldives: {
    kind: "parts",
    // Two low waves, the second back from the right. The islands are dots,
    // in `STATION_SHAPE_DOTS` below.
    parts: MALDIVES_WAVES,
  },
  quanzhou: {
    kind: "parts",
    // Three sails from the bow back, the mainsail tallest, then the hull.
    // The hull holds the lowest point, so the lead-in moves it first and runs
    // it from the stern (its lower end) to the bow, next to the first sail.
    parts: [
      ...sail(0.5, 0.46, 0.95),
      ...sail(-0.25, 0.62, 1.4),
      ...sail(-0.86, 0.48, 1.05),
      part(
        cubicBezierPath([
          quadraticBezier([-1.1, -0.5, 0], [0, -1.05, 0], [1.15, -0.42, 0]),
        ]),
      ),
    ],
  },
  timbuktu: {
    kind: "parts",
    // Three dunes from far to near, each running back the way the last one
    // came, then the setting sun. The lead-in moves the nearest first.
    parts: [
      part(
        functionGraph(
          -1.2,
          1.2,
          (x) =>
            0.05 + 0.2 * Math.sin(x * 2.6 + 0.4) + 0.06 * Math.sin(x * 6.1),
        ),
      ),
      part(
        functionGraph(
          1.2,
          -1.2,
          (x) =>
            -0.3 + 0.16 * Math.sin(x * 3.3 + 2.1) + 0.05 * Math.sin(x * 7.4),
        ),
      ),
      part(
        functionGraph(
          -1.2,
          1.2,
          (x) =>
            -0.62 + 0.12 * Math.sin(x * 4.1 + 0.9) + 0.04 * Math.sin(x * 9.2),
        ),
      ),
      part(circle({ radius: 0.17 }), { offset: [0.62, 0.62, 0] }),
    ],
  },
  fez: {
    kind: "glyph",
    // The finale's title word, رحلة.
    glyph: rihla satisfies GlyphData,
  },
};

/**
 * Stations whose shape has no lead-in: the finale's calligraphy is gathered
 * from the land's dots, so no line rises into it from below.
 */
const WITHOUT_LEAD_IN: readonly StationId[] = ["fez"];

/**
 * Where each station's lead-in runs, in the shape's normalised coordinates,
 * after the design draft's `tail()`: from below the bottom of the screen,
 * nearer the camera than the shape, left of the join, rising into it from
 * below right. The camera sits at about (0, −0.4, 4.3) in these units, so at
 * z = 2.2 the screen's bottom edge is near y = −1.4. To tune by eye.
 */
export const LEAD_IN: LeadInOptions = {
  start: { offsetX: -0.9, y: -1.8, z: 2.2 },
  startControl: { offsetX: 0.1, rise: 0.45, depth: 0.55 },
  arrivalControl: [0.55, -0.75, 0],
};

/** Every station's shape with its lead-in, prepared once at load. */
export const STATION_SHAPES = Object.fromEntries(
  Object.entries(STATION_SHAPE_SOURCES).map(([id, source]) => {
    if (!source) {
      return [id, null];
    }

    if (WITHOUT_LEAD_IN.includes(id as StationId)) {
      // The same line, with a lead-in of no length, which nothing dims.
      const shape = prepareShape(source, POINT_COUNT);
      const bare: LedInShape = {
        ...shape,
        closed: false,
        leadIn: { start: 0, end: 0 },
        leadInFade: { start: 0, end: 0 },
      };

      return [id, bare];
    }

    return [id, prepareShapeWithLeadIn(source, POINT_COUNT, LEAD_IN)];
  }),
) as Record<StationId, LedInShape | null>;
