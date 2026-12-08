import { describe, expect, it } from "vitest";
import { getSegmentDimming } from "./dimming";

// Nine points open (or eight closed) make eight segments, each 1/8 of the
// line. Segment i's midpoint is (2i + 1) / 16: every one exact in binary.
const DIM = 0.25;

describe("getSegmentDimming", () => {
  it("has one factor per segment: n − 1 open, n closed", () => {
    expect(getSegmentDimming([], 9, false, DIM)).toHaveLength(8);
    expect(getSegmentDimming([], 9, true, DIM)).toHaveLength(9);
  });

  it("leaves every segment at 1 with no jumps", () => {
    expect(Array.from(getSegmentDimming([], 9, false, DIM))).toEqual([
      1, 1, 1, 1, 1, 1, 1, 1,
    ]);
  });

  it("dims the segments inside a jump", () => {
    // Midpoints 5/16 and 7/16 fall inside 0.25–0.5.
    expect(
      Array.from(getSegmentDimming([{ start: 0.25, end: 0.5 }], 9, false, DIM)),
    ).toEqual([1, 1, DIM, DIM, 1, 1, 1, 1]);
  });

  it("dims every jump", () => {
    expect(
      Array.from(
        getSegmentDimming(
          [
            { start: 0, end: 0.125 },
            { start: 0.75, end: 1 },
          ],
          9,
          false,
          DIM,
        ),
      ),
    ).toEqual([DIM, 1, 1, 1, 1, 1, DIM, DIM]);
  });

  it("goes by each segment's midpoint at a jump's edges", () => {
    // Segment 2 runs 4/16–6/16, midpoint 5/16 = 0.3125.
    const inside = getSegmentDimming([{ start: 0.3, end: 0.5 }], 9, false, DIM);
    const outside = getSegmentDimming(
      [{ start: 0.32, end: 0.5 }],
      9,
      false,
      DIM,
    );
    expect(inside[2]).toBe(DIM);
    expect(outside[2]).toBe(1);
  });

  it("includes a midpoint that falls exactly on a jump's edge", () => {
    expect(
      getSegmentDimming([{ start: 0.3125, end: 0.3125 }], 9, false, DIM)[2],
    ).toBe(DIM);
  });

  it("spaces a closed line's segments by 1 / n, closing segment last", () => {
    // Eight points closed: eight segments of 1/8, the last from point 7 to 0.
    expect(
      Array.from(getSegmentDimming([{ start: 0.875, end: 1 }], 8, true, DIM)),
    ).toEqual([1, 1, 1, 1, 1, 1, 1, DIM]);
  });

  it("uses dimmed as the factor, 0 included", () => {
    expect(getSegmentDimming([{ start: 0, end: 1 }], 2, false, 0)[0]).toBe(0);
  });

  it("throws RangeError for fewer than two points or a fractional count", () => {
    expect(() => getSegmentDimming([], 1, false, DIM)).toThrow(RangeError);
    expect(() => getSegmentDimming([], 2.5, false, DIM)).toThrow(RangeError);
  });

  it("throws RangeError when dimmed is outside 0–1", () => {
    expect(() => getSegmentDimming([], 9, false, -0.25)).toThrow(RangeError);
    expect(() => getSegmentDimming([], 9, false, 1.5)).toThrow(RangeError);
    expect(() => getSegmentDimming([], 9, false, Number.NaN)).toThrow(
      RangeError,
    );
  });
});
