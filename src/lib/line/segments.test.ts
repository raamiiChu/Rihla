import { describe, expect, it } from "vitest";
import { SEGMENT_STRIDE, writeSegments } from "./segments";

// Three points, easy to tell apart in the output.
const A = [1, 2, 3];
const B = [4, 5, 6];
const C = [7, 8, 9];
const POINTS = new Float32Array([...A, ...B, ...C]);

/** Room for `segments` segments, filled with a value no segment holds. */
const bufferFor = (segments: number) =>
  new Float32Array(segments * SEGMENT_STRIDE).fill(-1);

describe("writeSegments", () => {
  it("writes an open line as n − 1 segments, each from one point to the next", () => {
    const out = bufferFor(2);
    expect(writeSegments(POINTS, false, out)).toBe(2);
    expect(Array.from(out)).toEqual([...A, ...B, ...B, ...C]);
  });

  it("closes a closed line with a segment from the last point to the first", () => {
    const out = bufferFor(3);
    expect(writeSegments(POINTS, true, out)).toBe(3);
    expect(Array.from(out)).toEqual([...A, ...B, ...B, ...C, ...C, ...A]);
  });

  it("leaves the floats past the last segment untouched", () => {
    // Room for a closed line, written open: the last segment's slot stays.
    const out = bufferFor(3);
    writeSegments(POINTS, false, out);
    expect(Array.from(out.subarray(2 * SEGMENT_STRIDE))).toEqual([
      -1, -1, -1, -1, -1, -1,
    ]);
  });

  it("handles the smallest line, two points", () => {
    const two = new Float32Array([...A, ...B]);

    const open = bufferFor(1);
    expect(writeSegments(two, false, open)).toBe(1);
    expect(Array.from(open)).toEqual([...A, ...B]);

    const closed = bufferFor(2);
    expect(writeSegments(two, true, closed)).toBe(2);
    expect(Array.from(closed)).toEqual([...A, ...B, ...B, ...A]);
  });

  it("throws RangeError when points are not whole points", () => {
    expect(() =>
      writeSegments(new Float32Array(7), false, bufferFor(4)),
    ).toThrow(RangeError);
  });

  it("throws RangeError for fewer than two points", () => {
    expect(() =>
      writeSegments(new Float32Array(A), false, bufferFor(4)),
    ).toThrow(RangeError);
  });

  it("throws RangeError when out has no room for every segment", () => {
    expect(() => writeSegments(POINTS, true, bufferFor(2))).toThrow(RangeError);
  });
});
