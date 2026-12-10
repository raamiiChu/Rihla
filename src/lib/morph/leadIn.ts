import { cubicBezierPath, sampleCurve, type Vec3 } from "@/lib/shapes/curves";
import { rotateStart } from "./align";
import { concatPoints } from "./concat";
import { LEAD_IN_FADE_FRACTION, LEAD_IN_FRACTION } from "./constants";
import {
  type ArcRange,
  CURVE_OVERSAMPLING,
  type PreparedShape,
  prepareShape,
  type ShapeSource,
} from "./prepare";
import { getAccumulatedLengths, resample } from "./resample";

/**
 * Where the lead-in runs, in the shape's normalised coordinates (+Y up, +Z
 * towards the camera), as a cubic Bézier into the join J. Follows the design
 * draft's `tail()`.
 */
export type LeadInOptions = {
  /**
   * Its first point: x beside J's, y and z fixed, so it sits below the
   * bottom of the screen whatever the shape.
   */
  start: { offsetX: number; y: number; z: number };
  /**
   * The control point leaving the start: x beside it, `rise` of the way up
   * to J's height, `depth` of the start's z kept.
   */
  startControl: { offsetX: number; rise: number; depth: number };
  /** The control point arriving at J, as an offset from J. */
  arrivalControl: Vec3;
};

export type LeadInShares = {
  /** The share of the points the lead-in takes. */
  fraction?: number;
  /** The share of its length, at its end, that fades out. */
  fadeFraction?: number;
};

/** A station's shape with its lead-in in front: one open line. */
export type LedInShape = PreparedShape & {
  closed: false;
  /** The lead-in, from the line's start to the join, where the shape begins. */
  leadIn: ArcRange;
  /** The end of the lead-in that fades out, reaching 0 at the join. */
  leadInFade: ArcRange;
};

/** Two heights closer than this count as equal. */
const HEIGHT_TOLERANCE = 1e-6;

const getPoint = (points: Float32Array, i: number): Vec3 => [
  points[i * 3],
  points[i * 3 + 1],
  points[i * 3 + 2],
];

const getLastPoint = (points: Float32Array): Vec3 =>
  getPoint(points, points.length / 3 - 1);

const distance = (a: Vec3, b: Vec3) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** The index of the lowest point (smallest y), the first of any ties. */
const getLowestIndex = (points: Float32Array): number => {
  let lowest = 0;
  for (let i = 1; i < points.length / 3; i++) {
    if (points[i * 3 + 1] < points[lowest * 3 + 1]) {
      lowest = i;
    }
  }
  return lowest;
};

/** The points in the opposite order: an open line run the other way. */
const reversePoints = (points: Float32Array): Float32Array => {
  const reversed = new Float32Array(points.length);
  const count = points.length / 3;
  for (let i = 0; i < count; i++) {
    reversed.set(points.subarray((count - 1 - i) * 3, (count - i) * 3), i * 3);
  }
  return reversed;
};

/**
 * Starts an open line at its lower end, reversing it if need be. With both
 * ends as low, the end farther from `centre` goes first (a spiral starts on
 * its outer ring).
 */
const startAtLowerEnd = (points: Float32Array, centre: Vec3): Float32Array => {
  const first = getPoint(points, 0);
  const last = getLastPoint(points);
  const heightDifference = last[1] - first[1];

  const lastGoesFirst =
    Math.abs(heightDifference) > HEIGHT_TOLERANCE
      ? heightDifference < 0
      : distance(last, centre) > distance(first, centre);

  return lastGoesFirst ? reversePoints(points) : points;
};

/**
 * A loop whose last point repeats its first, restarted at its lowest point
 * and repeating that one at the end instead.
 */
const startLoopAtLowest = (loop: Float32Array): Float32Array => {
  const ring = loop.subarray(0, loop.length - 3);
  const rotated = rotateStart(ring, getLowestIndex(ring));
  const result = new Float32Array(loop.length);
  result.set(rotated);
  result.set(rotated.subarray(0, 3), ring.length);
  return result;
};

const isLoop = (part: Float32Array) =>
  part.length >= 6 && distance(getPoint(part, 0), getLastPoint(part)) < 1e-6;

const getBoundingBoxCentre = (parts: readonly Float32Array[]): Vec3 => {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) {
    for (let i = 0; i < part.length; i++) {
      min[i % 3] = Math.min(min[i % 3], part[i]);
      max[i % 3] = Math.max(max[i % 3], part[i]);
    }
  }
  return [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
};

/**
 * Puts the part holding the lowest point first, starting at that point if
 * the part is a loop, else at its lower end. The other parts keep their
 * order and direction.
 */
export const orderPartsForLeadIn = (
  parts: readonly Float32Array[],
): Float32Array[] => {
  let lowestPart = 0;
  let lowestY = Infinity;
  parts.forEach((part, index) => {
    if (part.length === 0) {
      return;
    }
    const y = part[getLowestIndex(part) * 3 + 1];
    if (y < lowestY) {
      lowestY = y;
      lowestPart = index;
    }
  });

  const first = parts[lowestPart];
  const started = isLoop(first)
    ? startLoopAtLowest(first)
    : startAtLowerEnd(first, getBoundingBoxCentre(parts));

  return [started, ...parts.filter((_, index) => index !== lowestPart)];
};

/**
 * Starts a prepared curve where the lead-in joins it: a closed one at its
 * lowest point, opened and resampled to the same count; an open one at its
 * lower end. `normalize` has centred it, so its centre is the origin.
 */
const startCurveForLeadIn = (shape: PreparedShape): Float32Array => {
  if (!shape.closed) {
    return startAtLowerEnd(shape.points, [0, 0, 0]);
  }

  const { points } = shape;
  const loop = new Float32Array(points.length + 3);
  loop.set(points);
  loop.set(points.subarray(0, 3), points.length);
  const started = startLoopAtLowest(loop);
  return resample(started, points.length / 3, { closed: false }).points;
};

/**
 * The lead-in's points: `count` of them evenly spaced along the Bézier, from
 * the start below the screen to `join`, the last one exactly on it.
 */
const buildLeadIn = (
  join: Vec3,
  count: number,
  { start, startControl, arrivalControl }: LeadInOptions,
): Float32Array => {
  const from: Vec3 = [join[0] + start.offsetX, start.y, start.z];
  const leaving: Vec3 = [
    from[0] + startControl.offsetX,
    from[1] + startControl.rise * (join[1] - from[1]),
    from[2] * startControl.depth,
  ];
  const arriving: Vec3 = [
    join[0] + arrivalControl[0],
    join[1] + arrivalControl[1],
    join[2] + arrivalControl[2],
  ];

  const curve = cubicBezierPath([[from, leaving, arriving, join]]);
  const dense = sampleCurve(curve, count * CURVE_OVERSAMPLING, {
    closed: false,
  });
  const { points } = resample(dense, count, { closed: false });
  points.set(join, (count - 1) * 3);
  return points;
};

/**
 * Prepares a station's shape with its lead-in in front, as one open line of
 * `pointCount` points. The lead-in takes `round(pointCount × fraction)` of
 * them whatever its length; the shape is prepared and normalised on its own
 * with the rest, so the lead-in moves neither its centre nor its size.
 *
 * Where the lead-in joins the shape (+Y up):
 * - a closed curve: its lowest point; the result has no closing segment.
 * - an open curve: its lower end, or with both as low, the one farther from
 *   the centre.
 * - parts: the part holding the lowest point goes first, starting by the
 *   rules above; the others keep their order.
 * - a glyph: where its data starts, the rightmost contour, in reading order.
 *
 * The lead-in's last point is the shape's first, so the segment between them
 * has no length and is not a jump. Jumps move to the joined line's arc
 * fractions.
 *
 * @throws {RangeError} When either the lead-in or the shape would get fewer
 * than two points, `fadeFraction` is outside 0–1, or as `prepareShape` does.
 */
export const prepareShapeWithLeadIn = (
  source: ShapeSource,
  pointCount: number,
  options: LeadInOptions,
  {
    fraction = LEAD_IN_FRACTION,
    fadeFraction = LEAD_IN_FADE_FRACTION,
  }: LeadInShares = {},
): LedInShape => {
  const leadInCount = Math.round(pointCount * fraction);
  const shapeCount = pointCount - leadInCount;

  if (leadInCount < 2 || shapeCount < 2) {
    throw new RangeError(
      `prepareShapeWithLeadIn: ${pointCount} points at ${fraction} leave the lead-in ${leadInCount} and the shape ${shapeCount}; each needs at least 2`,
    );
  }

  if (!(fadeFraction >= 0 && fadeFraction <= 1)) {
    throw new RangeError(
      `prepareShapeWithLeadIn: fadeFraction must be between 0 and 1, got ${fadeFraction}`,
    );
  }

  const ordered: ShapeSource =
    source.kind === "parts"
      ? { kind: "parts", parts: orderPartsForLeadIn(source.parts) }
      : source;
  const shape = prepareShape(ordered, shapeCount);
  const shapePoints =
    source.kind === "curve" ? startCurveForLeadIn(shape) : shape.points;

  const leadInPoints = buildLeadIn(
    getPoint(shapePoints, 0),
    leadInCount,
    options,
  );
  const { points } = concatPoints([leadInPoints, shapePoints]);

  // The arc fraction of the join: the lead-in's length over the whole line's.
  const lengths = getAccumulatedLengths(points, { closed: false });
  const join = lengths[leadInCount - 1] / lengths[lengths.length - 1];
  const toLine = (t: number) => join + t * (1 - join);

  return {
    points,
    closed: false,
    jumps: shape.jumps.map(({ start, end }) => ({
      start: toLine(start),
      end: toLine(end),
    })),
    leadIn: { start: 0, end: join },
    leadInFade: { start: join * (1 - fadeFraction), end: join },
  };
};
