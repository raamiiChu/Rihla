import { describe, expect, it } from "vitest";
import { getFlowHead, getFlowWeight } from "./flow";

// Exact in binary, so results compare with toBe.
const TIMING = { duration: 8, gap: 2, length: 0.25 };

describe("getFlowHead", () => {
  it("starts at 0 and reaches 1 + length at the end of the run", () => {
    expect(getFlowHead(0, TIMING)).toBe(0);
    expect(getFlowHead(4, TIMING)).toBe(0.625);
    expect(getFlowHead(7.999, TIMING)).toBeCloseTo(1.25, 3);
  });

  it("rests between two runs", () => {
    expect(getFlowHead(8, TIMING)).toBeNull();
    expect(getFlowHead(9.5, TIMING)).toBeNull();
  });

  it("loops", () => {
    expect(getFlowHead(10, TIMING)).toBe(0);
    expect(getFlowHead(14, TIMING)).toBe(0.625);
  });

  it("copes with a negative time", () => {
    expect(getFlowHead(-6, TIMING)).toBe(0.625);
  });

  it("throws on timing that cannot loop", () => {
    expect(() => getFlowHead(0, { ...TIMING, duration: 0 })).toThrow(
      RangeError,
    );
    expect(() => getFlowHead(0, { ...TIMING, gap: -1 })).toThrow(RangeError);
    expect(() => getFlowHead(0, { ...TIMING, length: 0 })).toThrow(RangeError);
  });
});

describe("getFlowWeight", () => {
  it("is 1 at the head and falls to 0 at the tail's end", () => {
    expect(getFlowWeight(0.5, 0.5, 0.25)).toBe(1);
    expect(getFlowWeight(0.375, 0.5, 0.25)).toBe(0.5);
    expect(getFlowWeight(0.25, 0.5, 0.25)).toBe(0);
  });

  it("is 0 ahead of the head and behind the tail", () => {
    expect(getFlowWeight(0.625, 0.5, 0.25)).toBe(0);
    expect(getFlowWeight(0.125, 0.5, 0.25)).toBe(0);
  });

  it("lets the tail run out past the end of the route", () => {
    // Head at 1.125: the tail still covers the last stretch.
    expect(getFlowWeight(1, 1.125, 0.25)).toBe(0.5);
  });
});
