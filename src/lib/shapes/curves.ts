import { MathUtils } from "three";
import { assertFinite } from "./assertFinite";
import { START_ANGLE } from "./constants";

/** A point in 3D, `[x, y, z]`. */
export type Vec3 = readonly [number, number, number];

/**
 * A curve as a function of t, from 0 at its start to 1 at its end. t need not
 * follow arc length: `resample` evenly spaces the points afterwards.
 */
export type ParametricCurve = (t: number) => Vec3;

type SampleCurveOptions = {
  /**
   * Closed: t runs over [0, 1) and the last vertex does not repeat the first,
   * as `resample(..., { closed: true })` adds the closing segment itself.
   * Open: t runs over [0, 1], both ends included.
   */
  closed: boolean;
};

/**
 * Samples a curve at evenly spaced t into a polyline,
 * `[x0, y0, z0, x1, y1, z1, ...]`, ready for `resample`.
 *
 * - Open: vertex i is at t = i / (vertexCount − 1).
 * - Closed: vertex i is at t = i / vertexCount.
 *
 * @throws {RangeError} When vertexCount is not an integer of at least 2.
 */
export const sampleCurve = (
  curve: ParametricCurve,
  vertexCount: number,
  { closed }: SampleCurveOptions,
): Float32Array => {
  if (vertexCount < 2) {
    throw new RangeError("sampleCurve: vertexCount must be at least 2");
  }

  if (!Number.isInteger(vertexCount)) {
    throw new RangeError("sampleCurve: vertexCount must be an integer");
  }

  const segmentCount = closed ? vertexCount : vertexCount - 1;
  const points = new Float32Array(vertexCount * 3);

  for (let i = 0; i < vertexCount; i++) {
    const t = i / segmentCount;
    points.set(curve(t), i * 3);
  }
  return points;
};

type SpiralOptions = {
  /** How many times it winds round the centre; above 0, need not be whole. */
  turns: number;
  /** The radius at t = 0, from 0 up to but not including 1. */
  innerRadius: number;
};

/**
 * An Archimedean spiral on the z = 0 plane: the radius grows evenly from
 * `innerRadius` at t = 0 to 1 at t = 1, while the angle turns `turns` full
 * circles. It starts at the top, (0, innerRadius, 0), and winds anticlockwise,
 * like `starPolygon`. An open curve.
 *
 * - radius(t) = innerRadius + (1 − innerRadius) × t
 * - angle(t) = START_ANGLE + 2π × turns × t
 *
 * @throws {RangeError} When turns is not above 0, or innerRadius is outside
 * [0, 1).
 */
export const archimedeanSpiral = ({
  turns,
  innerRadius,
}: SpiralOptions): ParametricCurve => {
  assertFinite(turns, "archimedeanSpiral: turns must be a finite number");

  if (turns <= 0) {
    throw new RangeError("archimedeanSpiral: turns must be above 0");
  }

  assertFinite(
    innerRadius,
    "archimedeanSpiral: innerRadius must be a finite number",
  );

  if (innerRadius < 0 || innerRadius >= 1) {
    throw new RangeError(
      "archimedeanSpiral: innerRadius must be between 0 (inclusive) and 1 (exclusive)",
    );
  }

  return (t) => {
    const radius = innerRadius + (1 - innerRadius) * t;
    const angle = START_ANGLE + 2 * Math.PI * turns * t;
    return [radius * Math.cos(angle), radius * Math.sin(angle), 0];
  };
};

/** One sine wave in a `sineWaves` sum. */
export type SineComponent = {
  amplitude: number;
  /** Full cycles across the whole width; 0 makes the term a constant. */
  frequency: number;
  /** In radians. */
  phase: number;
};

/**
 * Sine waves added together, on the z = 0 plane. x runs from −1 at t = 0 to 1
 * at t = 1, and y is the sum of every component's
 * amplitude × sin(2π × frequency × t + phase). An open curve.
 *
 * One component is a regular wave; components whose frequencies are not
 * whole multiples of each other look irregular across the width. The
 * sawtooth series (1, ½, ⅓ … at frequencies 1, 2, 3 …) leans each crest like
 * a dune.
 *
 * @throws {RangeError} When any component's amplitude, frequency or phase is
 * not a finite number.
 */
export const sineWaves = (
  components: readonly [SineComponent, ...SineComponent[]],
): ParametricCurve => {
  for (let i = 0; i < components.length; i++) {
    const { amplitude, frequency, phase } = components[i];
    assertFinite(
      amplitude,
      `sineWaves: amplitude at index ${i} must be a finite number`,
    );
    assertFinite(
      frequency,
      `sineWaves: frequency at index ${i} must be a finite number`,
    );
    assertFinite(
      phase,
      `sineWaves: phase at index ${i} must be a finite number`,
    );
  }

  return (t) => {
    const x = MathUtils.lerp(-1, 1, t);
    const y = components.reduce((acc, { amplitude, frequency, phase }) => {
      return acc + amplitude * Math.sin(2 * Math.PI * frequency * t + phase);
    }, 0);
    return [x, y, 0];
  };
};

/**
 * The graph of y = f(x) on the z = 0 plane, x running from x0 at t = 0 to x1
 * at t = 1. With x1 below x0 it is drawn right to left. An open curve.
 *
 * f is not checked: it should give a finite y for every x between the two.
 *
 * @throws {RangeError} When x0 or x1 is not a finite number, or they are
 * equal (the graph would be a single point).
 */
export const functionGraph = (
  x0: number,
  x1: number,
  f: (x: number) => number,
): ParametricCurve => {
  assertFinite(x0, "functionGraph: x0 must be a finite number");
  assertFinite(x1, "functionGraph: x1 must be a finite number");

  if (x0 === x1) {
    throw new RangeError("functionGraph: x0 and x1 must differ");
  }

  return (t) => {
    const x = x0 + (x1 - x0) * t;
    return [x, f(x), 0];
  };
};

/** A cubic Bézier: start, two control points, end. */
export type CubicBezier = readonly [Vec3, Vec3, Vec3, Vec3];

/**
 * Cubic Bézier segments joined end to end. Each segment gets an equal share
 * of t, whatever its length: with m segments, segment i covers
 * [i / m, (i + 1) / m], and t = 1 is the last segment's end.
 *
 * Within a segment, at local u from 0 to 1:
 * B(u) = (1 − u)³ P0 + 3(1 − u)² u P1 + 3(1 − u) u² P2 + u³ P3
 *
 * Whether the path is closed is up to the data: when the last end equals the
 * first start, sample it with `closed: true`.
 *
 * @throws {RangeError} When any coordinate is not a finite number, or a
 * segment does not start exactly where the previous one ended.
 */
export const cubicBezierPath = (
  segments: readonly [CubicBezier, ...CubicBezier[]],
): ParametricCurve => {
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];

    for (let j = 0; j < segment.length; j++) {
      const [x, y, z] = segment[j];

      assertFinite(
        x,
        `cubicBezierPath: x at index ${i},${j} must be a finite number`,
      );
      assertFinite(
        y,
        `cubicBezierPath: y at index ${i},${j} must be a finite number`,
      );
      assertFinite(
        z,
        `cubicBezierPath: z at index ${i},${j} must be a finite number`,
      );
    }
  }

  for (let i = 0; i < segments.length - 1; i++) {
    const segment = segments[i];
    const nextSegment = segments[i + 1];

    const [x, y, z] = segment[3];
    const [nextX, nextY, nextZ] = nextSegment[0];

    if (x !== nextX || y !== nextY || z !== nextZ) {
      throw new RangeError(
        `cubicBezierPath: segment ${i + 1} does not start exactly where the previous one ended`,
      );
    }
  }

  const segmentCount = segments.length;

  return (t) => {
    // t × m: the whole part picks the segment, the fraction is u within it.
    // t = 1 gives m, past the last segment, so clamp it back to m − 1 (u = 1).
    const scaled = t * segmentCount;
    const index = Math.min(Math.floor(scaled), segmentCount - 1);
    const u = scaled - index;

    // The four weights, worked out once and shared by every axis.
    const inverse = 1 - u;
    const w0 = inverse ** 3;
    const w1 = 3 * inverse ** 2 * u;
    const w2 = 3 * inverse * u ** 2;
    const w3 = u ** 3;

    const [p0, p1, p2, p3] = segments[index];
    const axis = (a: 0 | 1 | 2) =>
      w0 * p0[a] + w1 * p1[a] + w2 * p2[a] + w3 * p3[a];

    return [axis(0), axis(1), axis(2)];
  };
};

const assertFinitePoint = (point: Vec3, message: string) => {
  for (let axis = 0; axis < 3; axis++) {
    assertFinite(point[axis], `${message} (axis ${axis})`);
  }
};

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/**
 * A straight segment as a cubic Bézier, its control points at a third and
 * two thirds of the way, so t moves along it at an even pace.
 *
 * @throws {RangeError} When any coordinate is not a finite number.
 */
export const lineSegment = (from: Vec3, to: Vec3): CubicBezier => {
  assertFinitePoint(from, "lineSegment: from must be finite");
  assertFinitePoint(to, "lineSegment: to must be finite");

  return [from, lerp3(from, to, 1 / 3), lerp3(from, to, 2 / 3), to];
};

/**
 * A quadratic Bézier raised to the cubic that draws the same curve: each
 * cubic control point sits two thirds of the way from its end to the
 * quadratic control point.
 *
 * @throws {RangeError} When any coordinate is not a finite number.
 */
export const quadraticBezier = (
  start: Vec3,
  control: Vec3,
  end: Vec3,
): CubicBezier => {
  assertFinitePoint(start, "quadraticBezier: start must be finite");
  assertFinitePoint(control, "quadraticBezier: control must be finite");
  assertFinitePoint(end, "quadraticBezier: end must be finite");

  return [start, lerp3(start, control, 2 / 3), lerp3(end, control, 2 / 3), end];
};

type CircleOptions = {
  /** Above 0. */
  radius: number;
};

/**
 * A circle on the z = 0 plane, centred on the origin. It starts at the top,
 * (0, radius, 0), and runs anticlockwise, like `starPolygon`, back to the top
 * at t = 1.
 *
 * - angle(t) = START_ANGLE + 2π × t
 *
 * As a part of a `parts` shape, which is one open line, sample it with
 * `closed: false` so its last vertex repeats the first and the ring closes.
 *
 * @throws {RangeError} When radius is not a finite number above 0.
 */
export const circle = ({ radius }: CircleOptions): ParametricCurve => {
  assertFinite(radius, "circle: radius must be a finite number");

  if (radius <= 0) {
    throw new RangeError("circle: radius must be above 0");
  }

  return (t) => {
    const angle = START_ANGLE + 2 * Math.PI * t;
    return [radius * Math.cos(angle), radius * Math.sin(angle), 0];
  };
};
