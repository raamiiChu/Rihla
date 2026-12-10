import { describe, expect, it } from "vitest";
import { getSegmentDimming } from "@/lib/line/dimming";
import type { ParametricCurve, Vec3 } from "@/lib/shapes/curves";
import type { GlyphData } from "./glyph";
import {
  type LeadInOptions,
  orderPartsForLeadIn,
  prepareShapeWithLeadIn,
} from "./leadIn";
import { prepareShape, type ShapeSource } from "./prepare";

// About production density: sparser, the lead-in's chords cut its bends.
const COUNT = 2000;
const LEAD_IN_COUNT = 200;

const OPTIONS: LeadInOptions = {
  start: { offsetX: -0.9, y: -1.8, z: 2.2 },
  startControl: { offsetX: 0.1, rise: 0.45, depth: 0.55 },
  arrivalControl: [0.55, -0.75, 0],
};

const withLeadIn = (source: ShapeSource, options = OPTIONS) =>
  prepareShapeWithLeadIn(source, COUNT, options, { fraction: 0.1 });

const pointAt = (points: Float32Array, i: number): Vec3 => [
  points[i * 3],
  points[i * 3 + 1],
  points[i * 3 + 2],
];

const distance = (a: Vec3, b: Vec3) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** The shape after the lead-in. */
const shapePart = (points: Float32Array) => points.slice(LEAD_IN_COUNT * 3);

const lowestY = (points: Float32Array) =>
  Math.min(...points.filter((_, i) => i % 3 === 1));

const line = (...vertices: Vec3[]) => new Float32Array(vertices.flat());

/** A flat line above, then a lower one that sinks to its right end. */
const TWO_LINES = [
  line([1, 0.5, 0], [-1, 0.5, 0]),
  line([-1, -0.5, 0], [1, -0.6, 0]),
];
const PARTS: ShapeSource = { kind: "parts", parts: TWO_LINES };

/** The parts shape alone, ordered as the lead-in orders it. */
const preparedAlone = () =>
  prepareShape(
    { kind: "parts", parts: orderPartsForLeadIn(TWO_LINES) },
    COUNT - LEAD_IN_COUNT,
  );

/** A unit circle from the top, anticlockwise. */
const circle: ParametricCurve = (t) => [
  Math.cos(Math.PI / 2 + 2 * Math.PI * t),
  Math.sin(Math.PI / 2 + 2 * Math.PI * t),
  0,
];

describe("prepareShapeWithLeadIn", () => {
  it("has pointCount points, the lead-in taking its share", () => {
    const { points } = withLeadIn(PARTS);
    expect(points).toHaveLength(COUNT * 3);
    expect(shapePart(points)).toHaveLength((COUNT - LEAD_IN_COUNT) * 3);
  });

  it("leaves the shape as prepareShape makes it on its own", () => {
    const { points } = withLeadIn(PARTS);
    expect(Array.from(shapePart(points))).toEqual(
      Array.from(preparedAlone().points),
    );
  });

  it("gives the lead-in the same count however long it is", () => {
    const far = withLeadIn(PARTS, {
      ...OPTIONS,
      start: { offsetX: -3, y: -6, z: 6 },
    });
    const near = withLeadIn(PARTS, {
      ...OPTIONS,
      start: { offsetX: -0.2, y: -1.2, z: 0.5 },
    });
    expect(Array.from(shapePart(far.points))).toEqual(
      Array.from(shapePart(near.points)),
    );
    expect(far.leadIn.end).toBeGreaterThan(near.leadIn.end);
  });

  it("starts at the camera's end and ends on the shape's first point", () => {
    const { points } = withLeadIn(PARTS);
    const join = pointAt(points, LEAD_IN_COUNT);
    const start = pointAt(points, 0);
    expect(start[0]).toBeCloseTo(join[0] + OPTIONS.start.offsetX, 5);
    expect(start[1]).toBeCloseTo(OPTIONS.start.y, 5);
    expect(start[2]).toBeCloseTo(OPTIONS.start.z, 5);
    expect(pointAt(points, LEAD_IN_COUNT - 1)).toEqual(join);
  });

  it("is an open line, a closed shape included", () => {
    expect(withLeadIn(PARTS).closed).toBe(false);
    expect(
      withLeadIn({ kind: "curve", curve: circle, closed: true }).closed,
    ).toBe(false);
  });

  it("marks the lead-in from 0 to the join, its last 20% fading", () => {
    const { points, leadIn, leadInFade } = withLeadIn(PARTS);
    let leadInLength = 0;
    let totalLength = 0;
    for (let i = 1; i < COUNT; i++) {
      const step = distance(pointAt(points, i - 1), pointAt(points, i));
      totalLength += step;
      if (i < LEAD_IN_COUNT) {
        leadInLength += step;
      }
    }
    expect(leadIn.start).toBe(0);
    expect(leadIn.end).toBeCloseTo(leadInLength / totalLength, 6);
    expect(leadInFade.end).toBe(leadIn.end);
    expect(leadInFade.start).toBeCloseTo(leadIn.end * 0.8, 10);
  });

  it("is full strength before the fade and dark by the join", () => {
    const { points, jumps, leadInFade } = withLeadIn(PARTS);
    const factors = getSegmentDimming(points, {
      closed: false,
      jumps,
      jumpDimming: 0,
      fadeOut: leadInFade,
    });
    // The lead-in's first half; the join's own zero-length segment; the
    // shape's first segment.
    for (let i = 0; i < LEAD_IN_COUNT / 2; i++) {
      expect(factors[i]).toBe(1);
    }
    expect(factors[LEAD_IN_COUNT - 1]).toBe(0);
    expect(factors[LEAD_IN_COUNT]).toBe(1);
  });

  it("moves the jumps onto the joined line, after the lead-in", () => {
    const { jumps, leadIn } = withLeadIn(PARTS);
    const alone = preparedAlone().jumps;
    const toLine = (t: number) => leadIn.end + t * (1 - leadIn.end);
    expect(jumps).toHaveLength(1);
    expect(jumps[0].start).toBeCloseTo(toLine(alone[0].start), 10);
    expect(jumps[0].end).toBeCloseTo(toLine(alone[0].end), 10);
  });

  describe("where it joins the shape", () => {
    it("a closed curve: its lowest point, running round back to it", () => {
      const { points } = withLeadIn({
        kind: "curve",
        curve: circle,
        closed: true,
      });
      const ring = shapePart(points);
      expect(ring[1]).toBeCloseTo(lowestY(ring), 6);
      expect(
        distance(pointAt(ring, 0), pointAt(ring, ring.length / 3 - 1)),
      ).toBeLessThan(1e-5);
    });

    it("an open curve: its lower end, reversed if need be", () => {
      const rising: ParametricCurve = (t) => [t, t, 0];
      const falling: ParametricCurve = (t) => [t, -t, 0];
      for (const curve of [rising, falling]) {
        const shape = shapePart(
          withLeadIn({ kind: "curve", curve, closed: false }).points,
        );
        expect(shape[1]).toBe(lowestY(shape));
      }
    });

    it("an open curve with both ends as low: the end farther out", () => {
      // One turn of a spiral, swapped across y = x: from (0.2, 0) on the
      // inside round to (1, 0) on the outside.
      const spiral: ParametricCurve = (t) => {
        const radius = 0.2 + 0.8 * t;
        const angle = Math.PI / 2 + 2 * Math.PI * t;
        return [radius * Math.sin(angle), radius * Math.cos(angle), 0];
      };
      const shape = shapePart(
        withLeadIn({ kind: "curve", curve: spiral, closed: false }).points,
      );
      const last = pointAt(shape, shape.length / 3 - 1);
      expect(Math.hypot(shape[0], shape[1])).toBeGreaterThan(
        Math.hypot(last[0], last[1]),
      );
    });

    it("parts: the part with the lowest point first, at its lower end", () => {
      const ordered = orderPartsForLeadIn(TWO_LINES);
      expect(Array.from(ordered[0])).toEqual(
        Array.from(line([1, -0.6, 0], [-1, -0.5, 0])),
      );
      expect(ordered[1]).toBe(TWO_LINES[0]);
    });

    it("parts: a loop starts at its lowest point and closes there", () => {
      const diamond = line(
        [0, 1, 0],
        [-1, 0, 0],
        [0, -1, 0],
        [1, 0, 0],
        [0, 1, 0],
      );
      const ordered = orderPartsForLeadIn([
        line([0, 2, 0], [1, 2, 0]),
        diamond,
      ]);
      expect(Array.from(ordered[0])).toEqual([
        0, -1, 0, 1, 0, 0, 0, 1, 0, -1, 0, 0, 0, -1, 0,
      ]);
    });

    it("parts: keeps the others in order and direction", () => {
      const a = line([0, 1, 0], [1, 1, 0]);
      const b = line([0, -1, 0], [1, -1.5, 0]);
      const c = line([1, 2, 0], [0, 2, 0]);
      const ordered = orderPartsForLeadIn([a, b, c]);
      expect(ordered.slice(1)).toEqual([a, c]);
    });

    it("a glyph: where its data starts", () => {
      const glyph: GlyphData = {
        text: "test",
        pointCount: 36,
        contours: [{ start: 0, end: 1 }],
        points: Array.from({ length: 36 }, (_, i) => [
          1 - i / 35,
          Math.sin(i),
          0,
        ]).flat(),
      };
      const { points } = prepareShapeWithLeadIn(
        { kind: "glyph", glyph },
        40,
        OPTIONS,
        { fraction: 0.1 },
      );
      expect(Array.from(points.slice(12, 15))).toEqual(
        glyph.points.slice(0, 3),
      );
    });
  });

  it("throws RangeError when the lead-in or the shape gets under 2 points", () => {
    expect(() =>
      prepareShapeWithLeadIn(PARTS, 10, OPTIONS, { fraction: 0.1 }),
    ).toThrow(RangeError);
    expect(() =>
      prepareShapeWithLeadIn(PARTS, 10, OPTIONS, { fraction: 0.95 }),
    ).toThrow(RangeError);
  });

  it("throws RangeError when fadeFraction is outside 0–1", () => {
    expect(() =>
      prepareShapeWithLeadIn(PARTS, COUNT, OPTIONS, { fadeFraction: 1.5 }),
    ).toThrow(RangeError);
  });
});
