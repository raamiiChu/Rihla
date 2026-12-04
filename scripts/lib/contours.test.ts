import { describe, expect, it } from "vitest";
import {
  type SampledContour,
  sampleContour,
  splitContours,
  unionContours,
} from "./contours";
import { layoutText, loadFont } from "./shape";

const amiri = loadFont("assets/fonts/amiri/Amiri-Regular.ttf");

describe("splitContours", () => {
  describe("hand-written paths", () => {
    it.each([
      {
        name: "one contour",
        d: "M0 0L1 0L1 1Z",
        expected: ["M0 0L1 0L1 1Z"],
      },
      {
        name: "two contours, written without spaces as fontkit does",
        d: "M0 0L1 0L1 1ZM2 2L3 2L3 3Z",
        expected: ["M0 0L1 0L1 1Z", "M2 2L3 2L3 3Z"],
      },
      {
        name: "two contours with spaces between them",
        d: "M0 0 L1 0 L1 1 Z M2 2 L3 2 L3 3 Z",
        expected: ["M0 0 L1 0 L1 1 Z", "M2 2 L3 2 L3 3 Z"],
      },
      {
        name: "curves, keeping every command with its own contour",
        d: "M0 0Q1 1 2 0ZM5 5Q6 6 7 5L8 5Z",
        expected: ["M0 0Q1 1 2 0Z", "M5 5Q6 6 7 5L8 5Z"],
      },
      {
        name: "leading and trailing whitespace",
        d: "  M0 0L1 0Z \n",
        expected: ["M0 0L1 0Z"],
      },
    ])("splits $name", ({ d, expected }) => {
      expect(splitContours(d)).toEqual(expected);
    });

    it("starts every contour with M and leaves none empty", () => {
      for (const contour of splitContours("M0 0L1 0ZM2 2L3 2ZM4 4L5 4Z")) {
        expect(contour.startsWith("M")).toBe(true);
        expect(contour.length).toBeGreaterThan(1);
      }
    });

    it.each(["", "   "])("returns no contours for %j", (d) => {
      expect(splitContours(d)).toEqual([]);
    });
  });

  describe("unsupported paths", () => {
    it("rejects a relative m, which would mean something else once split", () => {
      expect(() => splitContours("M0 0L1 0Zm2 2l1 0z")).toThrow(
        /splitContours/,
      );
    });

    it("rejects a path that does not start with M", () => {
      expect(() => splitContours("L1 0L1 1Z")).toThrow(/splitContours/);
    });
  });

  describe("Amiri's دهلي", () => {
    // Visual order, left to right: ي, ل, ه, د.
    const { glyphs } = layoutText(amiri, "دهلي");

    it("finds 2, 1, 3 and 1 contours in its four glyphs", () => {
      expect(glyphs.map(({ d }) => splitContours(d).length)).toEqual([
        2, 1, 3, 1,
      ]);
    });

    it("loses nothing: the contours join back into the glyph's path", () => {
      for (const { d } of glyphs) {
        expect(splitContours(d).join("")).toBe(d);
      }
    });
  });
});

/** Point i of a sampled contour, as [x, y, z]. */
const pointAt = (points: Float32Array, i: number) =>
  Array.from(points.subarray(i * 3, i * 3 + 3));

const pointCount = (points: Float32Array) => points.length / 3;

/** Expects two [x, y, z] to match within float error. */
const expectPointCloseTo = (actual: number[], expected: number[]) => {
  actual.forEach((value, axis) => {
    expect(value).toBeCloseTo(expected[axis], 4);
  });
};

/** A 10 × 10 square from (4, 0), anticlockwise on screen: 40 long. */
const SQUARE = "M4 0L14 0L14 10L4 10Z";

/**
 * A right-angled triangle, 34.14 long. Most of its length sits towards
 * x = 10, so the mean of its points lies right of its bounding box's middle.
 */
const TRIANGLE = "M0 0L10 0L10 10Z";

describe("sampleContour", () => {
  describe("spacing and count", () => {
    it.each([
      // 40 / 2 = 20 segments exactly.
      { spacing: 2, segments: 20 },
      // 40 / 3 = 13.3, rounded up so no gap is wider than 3.
      { spacing: 3, segments: 14 },
      // Wider than the whole contour: still one segment, there and back.
      { spacing: 100, segments: 1 },
    ])(
      "takes ceil(length / $spacing) = $segments segments, $segments + 1 points",
      ({ spacing, segments }) => {
        expect(pointCount(sampleContour(SQUARE, spacing).points)).toBe(
          segments + 1,
        );
      },
    );

    it("spaces the points evenly along the path", () => {
      // 20 segments of exactly 2: every fifth point lands on a corner.
      const { points } = sampleContour(SQUARE, 2);
      expectPointCloseTo(pointAt(points, 0), [4, 0, 0]);
      expectPointCloseTo(pointAt(points, 1), [6, 0, 0]);
      expectPointCloseTo(pointAt(points, 5), [14, 0, 0]);
      expectPointCloseTo(pointAt(points, 10), [14, 10, 0]);
      expectPointCloseTo(pointAt(points, 15), [4, 10, 0]);
    });

    it("never leaves a gap wider than spacing", () => {
      const { points } = sampleContour(TRIANGLE, 3);
      for (let i = 1; i < pointCount(points); i++) {
        const [x0, y0] = pointAt(points, i - 1);
        const [x1, y1] = pointAt(points, i);
        expect(Math.hypot(x1 - x0, y1 - y0)).toBeLessThanOrEqual(3 + 1e-6);
      }
    });
  });

  describe("start and end", () => {
    it.each([
      { name: "square", d: SQUARE, start: [4, 0, 0] },
      { name: "triangle", d: TRIANGLE, start: [0, 0, 0] },
    ])("starts at M and ends back on it: $name", ({ d, start }) => {
      const { points } = sampleContour(d, 2);
      expectPointCloseTo(pointAt(points, 0), start);
      expectPointCloseTo(pointAt(points, pointCount(points) - 1), start);
    });
  });

  describe("coordinates", () => {
    it("keeps SVG coordinates as they are, Y down, with z = 0", () => {
      // Above the baseline in SVG terms: negative y must stay negative.
      const { points } = sampleContour("M0 -10L10 -10L10 -20Z", 2);
      for (let i = 0; i < pointCount(points); i++) {
        const [, y, z] = pointAt(points, i);
        expect(y).toBeLessThanOrEqual(-10 + 1e-6);
        expect(z).toBe(0);
      }
    });

    it("finds the middle of the bounding box, not the mean of the points", () => {
      expect(sampleContour(SQUARE, 2).centreX).toBeCloseTo(9, 4);
      // The mean would be pulled right, towards the long sides at x = 10.
      expect(sampleContour(TRIANGLE, 2).centreX).toBeCloseTo(5, 4);
    });

    it("follows curves, not just their end points", () => {
      // Q bulges below the chord from (0, 0) to (10, 0): some point must too.
      const { points } = sampleContour("M0 0Q5 10 10 0Z", 1);
      const ys = Array.from(
        { length: pointCount(points) },
        (_, i) => pointAt(points, i)[1],
      );
      expect(Math.max(...ys)).toBeGreaterThan(4);
    });
  });

  describe("unsupported input", () => {
    it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
      "rejects a spacing of %s",
      (spacing) => {
        expect(() => sampleContour(SQUARE, spacing)).toThrow(RangeError);
      },
    );

    it("rejects a contour with no length", () => {
      expect(() => sampleContour("M3 3Z", 2)).toThrow(RangeError);
    });
  });

  describe("Amiri's دهلي", () => {
    const contours = layoutText(amiri, "دهلي").glyphs.flatMap(({ d }) =>
      splitContours(d),
    );

    it("samples all seven contours, each ending back on its start", () => {
      expect(contours).toHaveLength(7);
      for (const contour of contours) {
        const { points } = sampleContour(contour, 2);
        expectPointCloseTo(
          pointAt(points, pointCount(points) - 1),
          pointAt(points, 0),
        );
      }
    });
  });
});

/**
 * A closed square from (x, y), corners in order and back to the first.
 * `reversed` runs it the other way round, as a font writes a hole.
 */
const square = (
  x: number,
  y: number,
  size: number,
  reversed = false,
): SampledContour => {
  const corners = [
    [x, y],
    [x + size, y],
    [x + size, y + size],
    [x, y + size],
  ];
  if (reversed) {
    corners.reverse();
  }
  const closed = [...corners, corners[0]];
  return {
    points: new Float32Array(closed.flatMap(([cx, cy]) => [cx, cy, 0])),
    centreX: x + size / 2,
  };
};

/** Unsigned area by the shoelace formula; the closing point adds nothing. */
const areaOf = ({ points }: SampledContour) => {
  let twice = 0;
  for (let i = 0; i + 3 < points.length; i += 3) {
    twice += points[i] * points[i + 4] - points[i + 3] * points[i + 1];
  }
  return Math.abs(twice / 2);
};

const xsOf = ({ points }: SampledContour) =>
  Array.from(points).filter((_, index) => index % 3 === 0);

describe("unionContours", () => {
  it("merges two overlapping contours into one outline", () => {
    const merged = unionContours([square(0, 0, 2), square(1, 1, 2)]);
    expect(merged).toHaveLength(1);
    // 4 + 4, less the 1 × 1 they share.
    expect(areaOf(merged[0])).toBeCloseTo(7);
  });

  it("keeps contours apart when they do not touch", () => {
    const merged = unionContours([square(0, 0, 1), square(5, 0, 1)]);
    expect(merged).toHaveLength(2);
  });

  it("keeps a hole that runs the other way round", () => {
    const merged = unionContours([square(0, 0, 4), square(1, 1, 2, true)]);
    const areas = merged.map(areaOf).sort((a, b) => a - b);
    expect(areas).toHaveLength(2);
    expect(areas[0]).toBeCloseTo(4);
    expect(areas[1]).toBeCloseTo(16);
  });

  it("fills a contour inside another running the same way, as nonzero does", () => {
    const merged = unionContours([square(0, 0, 4), square(1, 1, 2)]);
    expect(merged).toHaveLength(1);
    expect(areaOf(merged[0])).toBeCloseTo(16);
  });

  it("closes each contour, back on its first point", () => {
    const [{ points }] = unionContours([square(0, 0, 2), square(1, 1, 2)]);
    const last = points.length - 3;
    expect([points[last], points[last + 1]]).toEqual([points[0], points[1]]);
  });

  it("starts each contour at its rightmost point", () => {
    const [merged] = unionContours([square(0, 0, 2), square(1, 1, 2)]);
    expect(merged.points[0]).toBe(Math.max(...xsOf(merged)));
  });

  it("works out centreX from the merged outline", () => {
    const [merged] = unionContours([square(0, 0, 2), square(1, 1, 2)]);
    expect(merged.centreX).toBeCloseTo(1.5);
  });

  it("returns no contours for none", () => {
    expect(unionContours([])).toEqual([]);
  });
});
