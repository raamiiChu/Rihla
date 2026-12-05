import { beforeAll, describe, expect, it } from "vitest";
import type { GlyphData } from "@/lib/morph/glyph";
import { buildGlyph, GLYPH_DECIMAL_PLACES, toJsonPoints } from "./glyph";

describe("toJsonPoints", () => {
  it("flips every Y and leaves X and Z alone", () => {
    expect(toJsonPoints(Float32Array.of(1, 2, 3, 4, 5, 6), 4)).toEqual([
      1, -2, 3, 4, -5, 6,
    ]);
  });

  it("rounds to the given decimal places", () => {
    expect(toJsonPoints(Float32Array.of(0.12346, 0.5, 0.98761), 4)).toEqual([
      0.1235, -0.5, 0.9876,
    ]);
    expect(toJsonPoints(Float32Array.of(0.12346, 0.5, 0.98761), 2)).toEqual([
      0.12, -0.5, 0.99,
    ]);
  });

  it("clears the float32 noise from values like 0.1", () => {
    // In a Float32Array, 0.1 is stored as 0.10000000149…
    expect(toJsonPoints(Float32Array.of(0.1, 0.2, 0.3), 4)).toEqual([
      0.1, -0.2, 0.3,
    ]);
  });

  it("rounds to whole numbers at 0 decimal places", () => {
    expect(toJsonPoints(Float32Array.of(1.4, 2.6, -3.4), 0)).toEqual([
      1, -3, -3,
    ]);
  });

  it("never gives −0", () => {
    // `toEqual` tells 0 and −0 apart, so this is what tests would trip on.
    const result = toJsonPoints(Float32Array.of(0, 0, 0, 1, -0.00001, 0), 4);

    for (const value of result) {
      expect(Object.is(value, -0)).toBe(false);
    }
  });

  it("returns a plain array and leaves the input untouched", () => {
    const points = Float32Array.of(1, 2, 3);
    const result = toJsonPoints(points, 4);

    expect(Array.isArray(result)).toBe(true);
    expect(Array.from(points)).toEqual([1, 2, 3]);
  });

  it("returns an empty array for no points", () => {
    expect(toJsonPoints(new Float32Array(0), 4)).toEqual([]);
  });

  it("throws when the length is not a multiple of 3", () => {
    expect(() => toJsonPoints(Float32Array.of(1, 2, 3, 4), 4)).toThrow(
      RangeError,
    );
  });

  it.each([-1, 1.5, Number.NaN])(
    "throws on %f decimal places",
    (decimalPlaces) => {
      expect(() =>
        toJsonPoints(Float32Array.of(1, 2, 3), decimalPlaces),
      ).toThrow(RangeError);
    },
  );
});

/** A closed square in SVG coordinates (Y down), corner at (x, y). */
const square = (x: number, y: number, size: number) =>
  `M${x} ${y}L${x + size} ${y}L${x + size} ${y + size}L${x} ${y + size}Z`;

// Two squares that do not touch: the right one lower down the SVG canvas.
const LEFT_HIGH = square(0, 0, 10);
const RIGHT_LOW = square(20, 30, 10);

const OPTIONS = { text: "test", sampleSpacing: 1, pointCount: 256 };

/** The points that fall within one contour's stretch of the line. */
const pointsOf = (glyph: GlyphData, contourIndex: number) => {
  const { start, end } = glyph.contours[contourIndex];
  const last = glyph.pointCount - 1;
  const points: { x: number; y: number }[] = [];

  for (let i = Math.ceil(start * last); i <= Math.floor(end * last); i++) {
    points.push({ x: glyph.points[i * 3], y: glyph.points[i * 3 + 1] });
  }

  return points;
};

const mean = (values: number[]) =>
  values.reduce((total, value) => total + value, 0) / values.length;

const isRounded = (value: number) => {
  const scaled = value * 10 ** GLYPH_DECIMAL_PLACES;
  return Math.abs(scaled - Math.round(scaled)) < 1e-6;
};

describe("buildGlyph", () => {
  describe("the result", () => {
    let glyph: GlyphData;

    // Built once for the block; in `beforeAll` so a throw fails these tests
    // rather than the whole file.
    beforeAll(() => {
      glyph = buildGlyph([LEFT_HIGH, RIGHT_LOW], OPTIONS);
    });

    it("passes the text through", () => {
      expect(glyph.text).toBe("test");
    });

    it("holds `pointCount` points", () => {
      expect(glyph.pointCount).toBe(256);
      expect(glyph.points).toHaveLength(256 * 3);
    });

    it("lies flat, with every Z at 0", () => {
      for (let i = 2; i < glyph.points.length; i += 3) {
        expect(glyph.points[i]).toBe(0);
      }
    });

    it("holds finite numbers only", () => {
      const numbers = [
        ...glyph.points,
        ...glyph.contours.flatMap(({ start, end }) => [start, end]),
      ];

      expect(numbers.every(Number.isFinite)).toBe(true);
    });

    it("rounds every number, contours included", () => {
      const numbers = [
        ...glyph.points,
        ...glyph.contours.flatMap(({ start, end }) => [start, end]),
      ];

      expect(numbers.every(isRounded)).toBe(true);
    });

    it("is normalised: centred, with the furthest point at 1", () => {
      const xs = glyph.points.filter((_, i) => i % 3 === 0);
      const ys = glyph.points.filter((_, i) => i % 3 === 1);
      const furthest = Math.max(...xs.map((x, i) => Math.hypot(x, ys[i])));

      expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(0, 3);
      expect((Math.min(...ys) + Math.max(...ys)) / 2).toBeCloseTo(0, 3);
      expect(furthest).toBeCloseTo(1, 3);
    });
  });

  describe("contours", () => {
    it("keeps one per separate outline", () => {
      expect(buildGlyph([LEFT_HIGH, RIGHT_LOW], OPTIONS).contours).toHaveLength(
        2,
      );
    });

    it("merges outlines that overlap into one", () => {
      const glyph = buildGlyph([square(0, 0, 10), square(5, 0, 10)], OPTIONS);

      expect(glyph.contours).toHaveLength(1);
    });

    it("splits a path with several contours", () => {
      expect(buildGlyph([`${LEFT_HIGH} ${RIGHT_LOW}`], OPTIONS)).toEqual(
        buildGlyph([LEFT_HIGH, RIGHT_LOW], OPTIONS),
      );
    });

    it("runs from 0 to 1, in order, without overlapping", () => {
      const { contours } = buildGlyph(
        [LEFT_HIGH, RIGHT_LOW, square(50, 0, 10)],
        OPTIONS,
      );

      expect(contours[0].start).toBe(0);
      expect(contours[contours.length - 1].end).toBe(1);
      contours.forEach(({ start, end }, i) => {
        expect(start).toBeLessThanOrEqual(end);
        if (i > 0) {
          expect(contours[i - 1].end).toBeLessThanOrEqual(start);
        }
      });
    });

    it("orders them right to left, whatever order the paths come in", () => {
      const glyph = buildGlyph([LEFT_HIGH, RIGHT_LOW], OPTIONS);

      expect(mean(pointsOf(glyph, 0).map(({ x }) => x))).toBeGreaterThan(
        mean(pointsOf(glyph, 1).map(({ x }) => x)),
      );
      expect(buildGlyph([RIGHT_LOW, LEFT_HIGH], OPTIONS)).toEqual(glyph);
    });
  });

  it("flips Y up: lower on the SVG canvas is lower in the result", () => {
    // Contour 0 is the right square, which sits lower on the canvas.
    const glyph = buildGlyph([LEFT_HIGH, RIGHT_LOW], OPTIONS);

    expect(mean(pointsOf(glyph, 0).map(({ y }) => y))).toBeLessThan(
      mean(pointsOf(glyph, 1).map(({ y }) => y)),
    );
  });

  describe("input", () => {
    it("throws when there are no paths", () => {
      expect(() => buildGlyph([], OPTIONS)).toThrow(RangeError);
    });

    it("throws when the paths are blank", () => {
      expect(() => buildGlyph(["", "  "], OPTIONS)).toThrow(RangeError);
    });

    it("throws on a spacing of 0", () => {
      expect(() =>
        buildGlyph([LEFT_HIGH], { ...OPTIONS, sampleSpacing: 0 }),
      ).toThrow(RangeError);
    });

    it("throws on a point count of 1", () => {
      expect(() =>
        buildGlyph([LEFT_HIGH], { ...OPTIONS, pointCount: 1 }),
      ).toThrow(RangeError);
    });
  });
});
