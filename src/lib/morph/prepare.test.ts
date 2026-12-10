import { describe, expect, it } from "vitest";
import type { ParametricCurve } from "@/lib/shapes/curves";
import type { GlyphData } from "./glyph";
import { prepareShape, toJumps } from "./prepare";

const COUNT = 64;

/** Distance of vertex i from the origin. */
const radiusOf = (points: Float32Array, i: number) =>
  Math.hypot(points[i * 3], points[i * 3 + 1], points[i * 3 + 2]);

const maxRadius = (points: Float32Array) =>
  Math.max(
    ...Array.from({ length: points.length / 3 }, (_, i) => radiusOf(points, i)),
  );

const distanceBetween = (points: Float32Array, a: number, b: number) =>
  Math.hypot(
    points[b * 3] - points[a * 3],
    points[b * 3 + 1] - points[a * 3 + 1],
    points[b * 3 + 2] - points[a * 3 + 2],
  );

/** A unit circle, starting at the top, anticlockwise. */
const circle: ParametricCurve = (t) => [
  Math.cos(Math.PI / 2 + 2 * Math.PI * t),
  Math.sin(Math.PI / 2 + 2 * Math.PI * t),
  0,
];

/** A straight line from (2, 3, 0) to (6, 3, 0): off-centre and longer than 2. */
const offsetLine: ParametricCurve = (t) => [2 + 4 * t, 3, 0];

describe("toJumps", () => {
  it("joins each contour's end to the next one's start", () => {
    expect(
      toJumps([
        { start: 0, end: 0.25 },
        { start: 0.5, end: 0.75 },
        { start: 0.875, end: 1 },
      ]),
    ).toEqual([
      { start: 0.25, end: 0.5 },
      { start: 0.75, end: 0.875 },
    ]);
  });

  it("has no jumps for one contour", () => {
    expect(toJumps([{ start: 0, end: 1 }])).toEqual([]);
  });

  it("has no jumps for no contours", () => {
    expect(toJumps([])).toEqual([]);
  });
});

describe("prepareShape: curve", () => {
  it("returns pointCount points", () => {
    const shape = prepareShape(
      { kind: "curve", curve: circle, closed: true },
      COUNT,
    );
    expect(shape.points).toHaveLength(COUNT * 3);
  });

  it("keeps the source's closed flag and has no jumps", () => {
    const closed = prepareShape(
      { kind: "curve", curve: circle, closed: true },
      COUNT,
    );
    const open = prepareShape(
      { kind: "curve", curve: offsetLine, closed: false },
      COUNT,
    );
    expect(closed.closed).toBe(true);
    expect(open.closed).toBe(false);
    expect(closed.jumps).toEqual([]);
    expect(open.jumps).toEqual([]);
  });

  it("normalises: centred on the origin, farthest point at 1", () => {
    // Before: x from 2 to 6. After: x from −1 to 1, y at 0.
    const { points } = prepareShape(
      { kind: "curve", curve: offsetLine, closed: false },
      COUNT,
    );
    expect(points[0]).toBeCloseTo(-1, 5);
    expect(points[1]).toBeCloseTo(0, 5);
    expect(points[(COUNT - 1) * 3]).toBeCloseTo(1, 5);
    expect(maxRadius(points)).toBeCloseTo(1, 5);
  });

  it("open: both ends of the curve are kept", () => {
    const { points } = prepareShape(
      { kind: "curve", curve: offsetLine, closed: false },
      COUNT,
    );
    expect(distanceBetween(points, 0, COUNT - 1)).toBeCloseTo(2, 5);
  });

  it("closed: spaces the points evenly, the last not repeating the first", () => {
    const { points } = prepareShape(
      { kind: "curve", curve: circle, closed: true },
      COUNT,
    );
    // A chord of one step round a dense circle; the closing step matches.
    const step = distanceBetween(points, 0, 1);
    expect(step).toBeGreaterThan(0);
    for (let i = 1; i < COUNT - 1; i++) {
      expect(distanceBetween(points, i, i + 1)).toBeCloseTo(step, 3);
    }
    expect(distanceBetween(points, COUNT - 1, 0)).toBeCloseTo(step, 3);
  });

  it("starts where the curve starts", () => {
    const { points } = prepareShape(
      { kind: "curve", curve: circle, closed: true },
      COUNT,
    );
    expect(points[0]).toBeCloseTo(0, 5);
    expect(points[1]).toBeCloseTo(1, 5);
  });
});

describe("prepareShape: parts", () => {
  // Three runs along the x axis, 1 long each, with gaps of 1 between them:
  // the joined line is 5 long, so every boundary is an exact fifth.
  const A = new Float32Array([0, 0, 0, 1, 0, 0]);
  const B = new Float32Array([2, 0, 0, 3, 0, 0]);
  const C = new Float32Array([4, 0, 0, 5, 0, 0]);

  it("returns pointCount points, as an open line", () => {
    const shape = prepareShape({ kind: "parts", parts: [A, B] }, COUNT);
    expect(shape.points).toHaveLength(COUNT * 3);
    expect(shape.closed).toBe(false);
  });

  it("marks one jump between each pair of neighbouring parts", () => {
    const { jumps } = prepareShape({ kind: "parts", parts: [A, B, C] }, COUNT);
    expect(jumps).toHaveLength(2);
    expect(jumps[0].start).toBeCloseTo(1 / 5, 6);
    expect(jumps[0].end).toBeCloseTo(2 / 5, 6);
    expect(jumps[1].start).toBeCloseTo(3 / 5, 6);
    expect(jumps[1].end).toBeCloseTo(4 / 5, 6);
  });

  it("has no jumps for a single part", () => {
    const { jumps } = prepareShape({ kind: "parts", parts: [B] }, COUNT);
    expect(jumps).toEqual([]);
  });

  it("normalises the joined line", () => {
    const { points } = prepareShape({ kind: "parts", parts: [A, B, C] }, COUNT);
    expect(points[0]).toBeCloseTo(-1, 5);
    expect(points[(COUNT - 1) * 3]).toBeCloseTo(1, 5);
    expect(maxRadius(points)).toBeCloseTo(1, 5);
  });

  it("throws RangeError when there are no parts", () => {
    expect(() => prepareShape({ kind: "parts", parts: [] }, COUNT)).toThrow(
      RangeError,
    );
  });

  it("throws RangeError when a part is empty", () => {
    expect(() =>
      prepareShape(
        { kind: "parts", parts: [A, new Float32Array(0), C] },
        COUNT,
      ),
    ).toThrow(RangeError);
  });
});

describe("prepareShape: glyph", () => {
  // Four points, already normalised as the build script writes them.
  const GLYPH: GlyphData = {
    text: "test",
    pointCount: 4,
    contours: [
      { start: 0, end: 0.25 },
      { start: 0.5, end: 1 },
    ],
    points: [1, 0, 0, 0.5, 0, 0, -0.5, 0, 0, -1, 0, 0],
  };

  it("uses its points as they are, as an open line", () => {
    const shape = prepareShape({ kind: "glyph", glyph: GLYPH }, 4);
    expect(shape.points).toBeInstanceOf(Float32Array);
    expect(Array.from(shape.points)).toEqual(GLYPH.points);
    expect(shape.closed).toBe(false);
  });

  it("takes its jumps from the contours", () => {
    const { jumps } = prepareShape({ kind: "glyph", glyph: GLYPH }, 4);
    expect(jumps).toEqual([{ start: 0.25, end: 0.5 }]);
  });

  it("resamples to another point count, keeping its jumps", () => {
    // Five points along the same line from 1 to −1: a spacing of 0.5.
    const shape = prepareShape({ kind: "glyph", glyph: GLYPH }, 5);
    expect(shape.points).toHaveLength(15);
    expect(Array.from(shape.points.filter((_, i) => i % 3 === 0))).toEqual([
      1, 0.5, 0, -0.5, -1,
    ]);
    expect(shape.closed).toBe(false);
    expect(shape.jumps).toEqual([{ start: 0.25, end: 0.5 }]);
  });
});
