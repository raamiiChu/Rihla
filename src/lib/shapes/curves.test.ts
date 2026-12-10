import { describe, expect, it } from "vitest";
import {
  archimedeanSpiral,
  type CubicBezier,
  circle,
  cubicBezierPath,
  functionGraph,
  lineSegment,
  type ParametricCurve,
  quadraticBezier,
  sampleCurve,
  sineWaves,
  type Vec3,
} from "./curves";

/** Compares a point to the expected one, axis by axis. */
const expectPoint = (actual: Vec3, expected: Vec3) => {
  expect(actual[0]).toBeCloseTo(expected[0], 6);
  expect(actual[1]).toBeCloseTo(expected[1], 6);
  expect(actual[2]).toBeCloseTo(expected[2], 6);
};

/** Puts t itself in x, so the samples show which t each vertex came from. */
const tInX: ParametricCurve = (t) => [t, 0, 0];

describe("sampleCurve", () => {
  it("returns vertexCount points, three floats each", () => {
    expect(sampleCurve(tInX, 7, { closed: false })).toHaveLength(21);
    expect(sampleCurve(tInX, 7, { closed: true })).toHaveLength(21);
  });

  it("open: spaces t evenly over [0, 1], both ends included", () => {
    const points = sampleCurve(tInX, 5, { closed: false });
    const ts = Array.from({ length: 5 }, (_, i) => points[i * 3]);
    expect(ts).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });

  it("closed: spaces t evenly over [0, 1), leaving t = 1 out", () => {
    const points = sampleCurve(tInX, 4, { closed: true });
    const ts = Array.from({ length: 4 }, (_, i) => points[i * 3]);
    expect(ts).toEqual([0, 0.25, 0.5, 0.75]);
  });

  it("open with two vertices: just the two ends", () => {
    const points = sampleCurve(tInX, 2, { closed: false });
    expect(Array.from(points)).toEqual([0, 0, 0, 1, 0, 0]);
  });

  it("copies every axis the curve returns", () => {
    const curve: ParametricCurve = (t) => [t, 2 * t, 1 - t];
    const points = sampleCurve(curve, 3, { closed: false });
    expect(Array.from(points)).toEqual([0, 0, 1, 0.5, 1, 0.5, 1, 2, 0]);
  });

  it.each([1, 0, -3])("throws RangeError when vertexCount is %s", (count) => {
    expect(() => sampleCurve(tInX, count, { closed: false })).toThrow(
      RangeError,
    );
  });

  it("throws RangeError when vertexCount is not an integer", () => {
    expect(() => sampleCurve(tInX, 2.5, { closed: true })).toThrow(RangeError);
  });
});

describe("archimedeanSpiral", () => {
  it("starts at the top, at innerRadius", () => {
    const spiral = archimedeanSpiral({ turns: 3, innerRadius: 0.25 });
    expectPoint(spiral(0), [0, 0.25, 0]);
  });

  it("starts at the centre when innerRadius is 0", () => {
    const spiral = archimedeanSpiral({ turns: 2, innerRadius: 0 });
    expectPoint(spiral(0), [0, 0, 0]);
  });

  it("ends at radius 1, back at the top after whole turns", () => {
    const spiral = archimedeanSpiral({ turns: 3, innerRadius: 0.25 });
    expectPoint(spiral(1), [0, 1, 0]);
  });

  it("winds anticlockwise: a quarter turn ends on the left", () => {
    const spiral = archimedeanSpiral({ turns: 0.25, innerRadius: 0 });
    expectPoint(spiral(1), [-1, 0, 0]);
  });

  it("grows the radius evenly with t", () => {
    // Halfway: radius 0.5, half a turn from the top, so straight down.
    const spiral = archimedeanSpiral({ turns: 1, innerRadius: 0 });
    expectPoint(spiral(0.5), [0, -0.5, 0]);

    // radius = 0.5 + 0.5 × 0.5 = 0.75, one full turn round.
    const offset = archimedeanSpiral({ turns: 2, innerRadius: 0.5 });
    expectPoint(offset(0.5), [0, 0.75, 0]);
  });

  it("stays on the z = 0 plane", () => {
    const spiral = archimedeanSpiral({ turns: 2.5, innerRadius: 0.125 });
    for (const t of [0, 0.125, 0.375, 0.625, 1]) {
      expect(spiral(t)[2]).toBe(0);
    }
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    "throws RangeError when turns is %s",
    (turns) => {
      expect(() => archimedeanSpiral({ turns, innerRadius: 0 })).toThrow(
        RangeError,
      );
    },
  );

  it.each([-0.25, 1, 1.5, Number.NaN])(
    "throws RangeError when innerRadius is %s",
    (innerRadius) => {
      expect(() => archimedeanSpiral({ turns: 1, innerRadius })).toThrow(
        RangeError,
      );
    },
  );
});

describe("sineWaves", () => {
  it("runs x from −1 to 1 across t", () => {
    const wave = sineWaves([{ amplitude: 1, frequency: 1, phase: 0 }]);
    expect(wave(0)[0]).toBeCloseTo(-1, 6);
    expect(wave(0.5)[0]).toBeCloseTo(0, 6);
    expect(wave(1)[0]).toBeCloseTo(1, 6);
  });

  it("one component: amplitude × sin(2π × frequency × t)", () => {
    const wave = sineWaves([{ amplitude: 2, frequency: 1, phase: 0 }]);
    expectPoint(wave(0.25), [-0.5, 2, 0]);
    expectPoint(wave(0.75), [0.5, -2, 0]);
  });

  it("frequency counts full cycles across the whole width", () => {
    // Three cycles: the first crest comes at a twelfth of the way.
    const wave = sineWaves([{ amplitude: 1, frequency: 3, phase: 0 }]);
    expect(wave(1 / 12)[1]).toBeCloseTo(1, 6);
  });

  it("shifts by phase, in radians", () => {
    const wave = sineWaves([
      { amplitude: 0.5, frequency: 1, phase: Math.PI / 2 },
    ]);
    expect(wave(0)[1]).toBeCloseTo(0.5, 6);
  });

  it("frequency 0 makes a constant term", () => {
    const wave = sineWaves([
      { amplitude: 0.5, frequency: 0, phase: Math.PI / 2 },
    ]);
    expect(wave(0.125)[1]).toBeCloseTo(0.5, 6);
    expect(wave(0.875)[1]).toBeCloseTo(0.5, 6);
  });

  it("adds the components together", () => {
    const wave = sineWaves([
      { amplitude: 1, frequency: 1, phase: 0 },
      { amplitude: 0.5, frequency: 2, phase: Math.PI / 2 },
    ]);
    // sin(π / 2) + 0.5 × sin(π + π / 2) = 1 − 0.5
    expect(wave(0.25)[1]).toBeCloseTo(0.5, 6);
  });

  it("stays on the z = 0 plane", () => {
    const wave = sineWaves([{ amplitude: 1, frequency: 2.3, phase: 1 }]);
    expect(wave(0.375)[2]).toBe(0);
  });

  it.each([
    { field: "amplitude", value: Number.NaN },
    { field: "frequency", value: Number.POSITIVE_INFINITY },
    { field: "phase", value: Number.NaN },
  ])(
    "throws RangeError when a component's $field is $value",
    ({ field, value }) => {
      const good = { amplitude: 1, frequency: 1, phase: 0 };
      expect(() => sineWaves([good, { ...good, [field]: value }])).toThrow(
        RangeError,
      );
    },
  );

  it("needs at least one component", () => {
    // @ts-expect-error An empty list is not a non-empty tuple.
    const call = () => sineWaves([]);
    expect(call).toBeTypeOf("function");
  });
});

describe("cubicBezierPath", () => {
  // Control points evenly spaced on a straight line: B(u) moves at even speed.
  const STRAIGHT: CubicBezier = [
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [3, 0, 0],
  ];

  // An arch: B(0.5) = (0.5, 0.75, 0), worked out from the formula.
  const ARCH: CubicBezier = [
    [0, 0, 0],
    [0, 1, 0],
    [1, 1, 0],
    [1, 0, 0],
  ];

  // Starts where ARCH ends.
  const DIP: CubicBezier = [
    [1, 0, 0],
    [1, -1, 0],
    [2, -1, 0],
    [2, 0, 0],
  ];

  it("passes through the segment's start and end", () => {
    const path = cubicBezierPath([ARCH]);
    expectPoint(path(0), [0, 0, 0]);
    expectPoint(path(1), [1, 0, 0]);
  });

  it("follows the cubic Bézier formula", () => {
    expectPoint(cubicBezierPath([ARCH])(0.5), [0.5, 0.75, 0]);
    expectPoint(cubicBezierPath([STRAIGHT])(0.5), [1.5, 0, 0]);
  });

  it("uses every axis, z included", () => {
    const lifted: CubicBezier = [
      [0, 0, 0],
      [0, 0, 1],
      [0, 0, 2],
      [0, 0, 3],
    ];
    expectPoint(cubicBezierPath([lifted])(0.5), [0, 0, 1.5]);
  });

  it("gives each segment an equal share of t", () => {
    const path = cubicBezierPath([ARCH, DIP]);
    // Halfway through the first segment.
    expectPoint(path(0.25), [0.5, 0.75, 0]);
    // The joint.
    expectPoint(path(0.5), [1, 0, 0]);
    // Halfway through the second.
    expectPoint(path(0.75), [1.5, -0.75, 0]);
  });

  it("ends exactly at the last segment's end at t = 1", () => {
    // Starts where DIP ends.
    const tail: CubicBezier = [
      [2, 0, 0],
      [3, 0, 0],
      [4, 0, 0],
      [5, 0, 0],
    ];
    expectPoint(cubicBezierPath([ARCH, DIP, tail])(1), [5, 0, 0]);
  });

  it.each<{ label: string; segment: CubicBezier }>([
    {
      label: "a control point is NaN",
      segment: [
        [0, 0, 0],
        [0, Number.NaN, 0],
        [1, 1, 0],
        [1, 0, 0],
      ],
    },
    {
      label: "an end point is Infinity",
      segment: [
        [0, 0, 0],
        [1, 0, 0],
        [2, 0, 0],
        [Number.POSITIVE_INFINITY, 0, 0],
      ],
    },
  ])("throws RangeError when $label", ({ segment }) => {
    expect(() => cubicBezierPath([segment])).toThrow(RangeError);
  });

  it("throws RangeError when a segment does not start where the last ended", () => {
    expect(() => cubicBezierPath([ARCH, STRAIGHT])).toThrow(RangeError);
  });

  it("needs at least one segment", () => {
    // @ts-expect-error An empty list is not a non-empty tuple.
    const call = () => cubicBezierPath([]);
    expect(call).toBeTypeOf("function");
  });
});

describe("circle", () => {
  it("starts at the top", () => {
    expectPoint(circle({ radius: 2 })(0), [0, 2, 0]);
  });

  it("runs anticlockwise: left at a quarter, bottom at a half, right at three quarters", () => {
    const curve = circle({ radius: 2 });

    expectPoint(curve(0.25), [-2, 0, 0]);
    expectPoint(curve(0.5), [0, -2, 0]);
    expectPoint(curve(0.75), [2, 0, 0]);
  });

  it("is back at the top at t = 1", () => {
    expectPoint(circle({ radius: 2 })(1), [0, 2, 0]);
  });

  it("keeps every point at the radius, on z = 0", () => {
    const curve = circle({ radius: 0.5 });

    for (let i = 0; i <= 64; i++) {
      const [x, y, z] = curve(i / 64);
      expect(Math.hypot(x, y)).toBeCloseTo(0.5, 6);
      expect(z).toBe(0);
    }
  });

  it("closes as an open sample: the last vertex repeats the first", () => {
    const points = sampleCurve(circle({ radius: 1 }), 9, { closed: false });
    const last = points.length - 3;

    expect(points[last]).toBeCloseTo(points[0], 6);
    expect(points[last + 1]).toBeCloseTo(points[1], 6);
    expect(points[last + 2]).toBeCloseTo(points[2], 6);
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    "throws a RangeError for radius %s",
    (radius) => {
      expect(() => circle({ radius })).toThrow(RangeError);
    },
  );
});

describe("functionGraph", () => {
  const square = (x: number) => x * x;

  it("starts at x0 and ends at x1, with y = f(x)", () => {
    const curve = functionGraph(-1, 2, square);
    expectPoint(curve(0), [-1, 1, 0]);
    expectPoint(curve(1), [2, 4, 0]);
  });

  it("moves x evenly with t", () => {
    const curve = functionGraph(-1, 1, square);
    expectPoint(curve(0.25), [-0.5, 0.25, 0]);
    expectPoint(curve(0.75), [0.5, 0.25, 0]);
  });

  it("runs right to left when x1 is below x0", () => {
    const curve = functionGraph(1, -1, (x) => x);
    expectPoint(curve(0), [1, 1, 0]);
    expectPoint(curve(1), [-1, -1, 0]);
  });

  it("throws a RangeError when x0 equals x1", () => {
    expect(() => functionGraph(0.5, 0.5, square)).toThrow(RangeError);
  });

  it.each([NaN, Infinity])(
    "throws a RangeError for an x0 or x1 of %s",
    (value) => {
      expect(() => functionGraph(value, 1, square)).toThrow(RangeError);
      expect(() => functionGraph(0, value, square)).toThrow(RangeError);
    },
  );
});

describe("lineSegment", () => {
  const from: Vec3 = [-1, 2, 0.5];
  const to: Vec3 = [2, -1, 0.5];

  it("keeps both ends", () => {
    const [start, , , end] = lineSegment(from, to);
    expect(start).toEqual(from);
    expect(end).toEqual(to);
  });

  it("puts the control points at a third and two thirds of the way", () => {
    const [, first, second] = lineSegment(from, to);
    expectPoint(first, [0, 1, 0.5]);
    expectPoint(second, [1, 0, 0.5]);
  });

  it("moves along the line at an even pace", () => {
    const curve = cubicBezierPath([lineSegment(from, to)]);
    for (const t of [0.25, 0.5, 0.75]) {
      expectPoint(curve(t), [-1 + 3 * t, 2 - 3 * t, 0.5]);
    }
  });

  it("throws a RangeError for a coordinate that is not finite", () => {
    expect(() => lineSegment([NaN, 0, 0], to)).toThrow(RangeError);
    expect(() => lineSegment(from, [0, 0, Infinity])).toThrow(RangeError);
  });
});

describe("quadraticBezier", () => {
  const start: Vec3 = [0, 0, 0];
  const control: Vec3 = [1, 2, 0];
  const end: Vec3 = [2, 0, 1];

  /** The quadratic itself: (1 − t)² P0 + 2(1 − t)t P1 + t² P2. */
  const quadraticAt = (t: number): Vec3 => {
    const u = 1 - t;
    const axis = (a: 0 | 1 | 2) =>
      u * u * start[a] + 2 * u * t * control[a] + t * t * end[a];
    return [axis(0), axis(1), axis(2)];
  };

  it("keeps both ends", () => {
    const [first, , , last] = quadraticBezier(start, control, end);
    expect(first).toEqual(start);
    expect(last).toEqual(end);
  });

  it("puts each control point two thirds of the way to the quadratic one", () => {
    const [, first, second] = quadraticBezier(start, control, end);
    expectPoint(first, [2 / 3, 4 / 3, 0]);
    expectPoint(second, [4 / 3, 4 / 3, 1 / 3]);
  });

  it("draws the same curve as the quadratic", () => {
    const curve = cubicBezierPath([quadraticBezier(start, control, end)]);
    for (let i = 0; i <= 8; i++) {
      expectPoint(curve(i / 8), quadraticAt(i / 8));
    }
  });

  it("throws a RangeError for a coordinate that is not finite", () => {
    expect(() => quadraticBezier(start, [1, NaN, 0], end)).toThrow(RangeError);
  });
});
