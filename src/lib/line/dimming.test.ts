import { describe, expect, it } from "vitest";
import { getSegmentDimming } from "./dimming";

const DIM = 0.25;

/** Points along the x axis at the given xs. */
const alongX = (xs: number[]) => new Float32Array(xs.flatMap((x) => [x, 0, 0]));

// Nine points one apart make eight segments, each 1/8 of the line. Segment
// i's midpoint is (2i + 1) / 16: every one exact in binary.
const EVEN = alongX([0, 1, 2, 3, 4, 5, 6, 7, 8]);

/** Eight points round a 2 × 2 square, one apart, the closing side included. */
const SQUARE = new Float32Array(
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
    [2, 2],
    [1, 2],
    [0, 2],
    [0, 1],
  ].flatMap(([x, y]) => [x, y, 0]),
);

const dim = (
  points: Float32Array,
  jumps: { start: number; end: number }[],
  closed = false,
) => Array.from(getSegmentDimming(points, { closed, jumps, jumpDimming: DIM }));

describe("getSegmentDimming", () => {
  it("has one factor per segment: n − 1 open, n closed", () => {
    expect(dim(EVEN, [])).toHaveLength(8);
    expect(dim(SQUARE, [], true)).toHaveLength(8);
    expect(dim(SQUARE, [], false)).toHaveLength(7);
  });

  it("leaves every segment at 1 with no jumps", () => {
    expect(dim(EVEN, [])).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
  });

  it("dims the segments inside a jump", () => {
    // Midpoints 5/16 and 7/16 fall inside 0.25–0.5.
    expect(dim(EVEN, [{ start: 0.25, end: 0.5 }])).toEqual([
      1,
      1,
      DIM,
      DIM,
      1,
      1,
      1,
      1,
    ]);
  });

  it("dims every jump", () => {
    expect(
      dim(EVEN, [
        { start: 0, end: 0.125 },
        { start: 0.75, end: 1 },
      ]),
    ).toEqual([DIM, 1, 1, 1, 1, 1, DIM, DIM]);
  });

  it("goes by each segment's midpoint at a jump's edges", () => {
    // Segment 2 runs 4/16–6/16, midpoint 5/16 = 0.3125.
    expect(dim(EVEN, [{ start: 0.3, end: 0.5 }])[2]).toBe(DIM);
    expect(dim(EVEN, [{ start: 0.32, end: 0.5 }])[2]).toBe(1);
  });

  it("includes a midpoint that falls exactly on a jump's edge", () => {
    expect(dim(EVEN, [{ start: 0.3125, end: 0.3125 }])[2]).toBe(DIM);
  });

  it("counts a closed line's closing segment last", () => {
    expect(dim(SQUARE, [{ start: 0.875, end: 1 }], true)).toEqual([
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      DIM,
    ]);
  });

  it("measures arc length, not index, when the spacing is uneven", () => {
    // Four short segments over 0–1, then four long ones over 1–10: the short
    // ones fill only the line's first tenth. By index, a jump over 0.5–1
    // would take the last four; by length segment 4's midpoint is at 0.25,
    // so it takes only the last three (midpoints 0.5, 0.675, 0.875).
    const uneven = alongX([0, 0.25, 0.5, 0.75, 1, 4, 6, 7.5, 10]);
    expect(dim(uneven, [{ start: 0.5, end: 1 }])).toEqual([
      1,
      1,
      1,
      1,
      1,
      DIM,
      DIM,
      DIM,
    ]);
  });

  it("uses jumpDimming as the factor, 0 included", () => {
    expect(
      getSegmentDimming(alongX([0, 1]), {
        closed: false,
        jumps: [{ start: 0, end: 1 }],
        jumpDimming: 0,
      })[0],
    ).toBe(0);
  });

  describe("fadeOut", () => {
    const fade = (points: Float32Array, start: number, end: number) =>
      getSegmentDimming(points, {
        closed: false,
        jumps: [],
        jumpDimming: DIM,
        fadeOut: { start, end },
      });

    it("stays at 1 before it, then falls to 0 at its end", () => {
      // Segments 4–7 have midpoints 9/16 to 15/16, inside 0.5–1.
      const factors = fade(EVEN, 0.5, 1);
      expect(Array.from(factors.slice(0, 4))).toEqual([1, 1, 1, 1]);
      for (let i = 5; i < 8; i++) {
        expect(factors[i]).toBeLessThan(factors[i - 1]);
      }
      expect(factors[7]).toBeLessThan(0.1);
    });

    it("reaches 0 on a segment that ends at its end", () => {
      // A repeated last point: a zero-length segment whose midpoint is 1.
      const joined = alongX([0, 1, 2, 3, 4, 4]);
      expect(
        getSegmentDimming(joined, {
          closed: false,
          jumps: [],
          jumpDimming: DIM,
          fadeOut: { start: 0.5, end: 1 },
        })[4],
      ).toBe(0);
    });

    it("eases with smoothstep: halfway along it is at a half", () => {
      // Segment 1's midpoint 3/16 is halfway through a fade over 1/16–5/16.
      expect(fade(EVEN, 1 / 16, 5 / 16)[1]).toBe(0.5);
    });

    it("ignores an empty fade", () => {
      expect(Array.from(fade(EVEN, 0.3125, 0.3125))).toEqual([
        1, 1, 1, 1, 1, 1, 1, 1,
      ]);
    });

    it("multiplies with a jump's dimming", () => {
      const factors = getSegmentDimming(EVEN, {
        closed: false,
        jumps: [{ start: 0, end: 1 }],
        jumpDimming: DIM,
        fadeOut: { start: 1 / 16, end: 5 / 16 },
      });
      expect(factors[1]).toBe(DIM * 0.5);
    });
  });

  describe("dimmed", () => {
    it("scales the segments within its range and leaves the rest", () => {
      // Segments 0–3 have midpoints 1/16 to 7/16, inside 0–0.5.
      const factors = getSegmentDimming(EVEN, {
        closed: false,
        jumps: [],
        jumpDimming: DIM,
        dimmed: { range: { start: 0, end: 0.5 }, factor: 0.375 },
      });
      expect(Array.from(factors)).toEqual([
        0.375, 0.375, 0.375, 0.375, 1, 1, 1, 1,
      ]);
    });

    it("multiplies with a jump and with fadeOut", () => {
      const factors = getSegmentDimming(EVEN, {
        closed: false,
        jumps: [{ start: 0, end: 0.125 }],
        jumpDimming: DIM,
        fadeOut: { start: 1 / 16, end: 5 / 16 },
        dimmed: { range: { start: 0, end: 0.5 }, factor: 0.5 },
      });
      expect(factors[0]).toBe(DIM * 0.5);
      expect(factors[1]).toBe(0.5 * 0.5);
    });

    it("throws RangeError when its factor is outside 0–1", () => {
      for (const factor of [-0.25, 1.5, Number.NaN]) {
        expect(() =>
          getSegmentDimming(EVEN, {
            closed: false,
            jumps: [],
            jumpDimming: DIM,
            dimmed: { range: { start: 0, end: 0.5 }, factor },
          }),
        ).toThrow(RangeError);
      }
    });
  });

  it("throws RangeError for fewer than two points or a broken point", () => {
    expect(() => dim(alongX([0]), [])).toThrow(RangeError);
    expect(() => dim(new Float32Array(7), [])).toThrow(RangeError);
  });

  it("throws RangeError when the line has no length", () => {
    expect(() => dim(alongX([2, 2, 2]), [])).toThrow(RangeError);
  });

  it("throws RangeError when jumpDimming is outside 0–1", () => {
    for (const jumpDimming of [-0.25, 1.5, Number.NaN]) {
      expect(() =>
        getSegmentDimming(EVEN, { closed: false, jumps: [], jumpDimming }),
      ).toThrow(RangeError);
    }
  });
});
