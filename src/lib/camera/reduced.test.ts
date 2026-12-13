import { describe, expect, it } from "vitest";
import type { StationRange } from "@/lib/timeline/stations";
import { createReducedRail, getReducedRail } from "./reduced";

// Every boundary is a multiple of 1/16, so the arithmetic is exact in binary.
// Flights: b 0.25–0.5 (midpoint 0.375), c 0.625–0.875 (midpoint 0.75).
// Dwells: a 0–0.25, b 0.5–0.625, c 0.875–1.
const RANGES: StationRange[] = [
  { id: "a", flightStart: 0, flightEnd: 0, dwellEnd: 0.25 },
  { id: "b", flightStart: 0.25, flightEnd: 0.5, dwellEnd: 0.625 },
  { id: "c", flightStart: 0.625, flightEnd: 0.875, dwellEnd: 1 },
];
const RAIL_POSITIONS = [0, 0.25, 1];

const read = (
  progress: number,
  ranges: readonly StationRange[] = RANGES,
  positions: readonly number[] = RAIL_POSITIONS,
) => {
  const { railProgress, opacity } = getReducedRail(
    progress,
    ranges,
    positions,
    createReducedRail(),
  );
  return { railProgress, opacity };
};

describe("getReducedRail", () => {
  describe("dwells", () => {
    it.each([
      { name: "the first dwell", progress: 0.125, railProgress: 0 },
      { name: "the start of a dwell", progress: 0.5, railProgress: 0.25 },
      { name: "the middle of a dwell", progress: 0.5625, railProgress: 0.25 },
      { name: "the last dwell", progress: 0.9375, railProgress: 1 },
      { name: "the very end", progress: 1, railProgress: 1 },
    ])(
      "$name ($progress) holds its station at full opacity",
      ({ progress, railProgress }) => {
        expect(read(progress)).toEqual({ railProgress, opacity: 1 });
      },
    );

    it("starts the journey at full opacity when the first flight is 0", () => {
      expect(read(0)).toEqual({ railProgress: 0, opacity: 1 });
    });
  });

  describe("flights", () => {
    it.each([
      // b: the camera stays at a (0) until 0.375, then sits at b (0.25).
      { name: "the start of a flight", progress: 0.25, rail: 0, opacity: 1 },
      { name: "a quarter into it", progress: 0.3125, rail: 0, opacity: 0.5 },
      { name: "its midpoint", progress: 0.375, rail: 0.25, opacity: 0 },
      { name: "three quarters in", progress: 0.4375, rail: 0.25, opacity: 0.5 },
      { name: "the end of the flight", progress: 0.5, rail: 0.25, opacity: 1 },
      // c: stays at b (0.25) until 0.75, then sits at c (1).
      {
        name: "the start of the next",
        progress: 0.625,
        rail: 0.25,
        opacity: 1,
      },
      {
        name: "just before its midpoint",
        progress: 0.6875,
        rail: 0.25,
        opacity: 0.5,
      },
      { name: "the next one's midpoint", progress: 0.75, rail: 1, opacity: 0 },
      { name: "after its midpoint", progress: 0.8125, rail: 1, opacity: 0.5 },
    ])(
      "$name ($progress) is at rail $rail, opacity $opacity",
      ({ progress, rail, opacity }) => {
        expect(read(progress)).toEqual({ railProgress: rail, opacity });
      },
    );
  });

  describe("first station", () => {
    // Flies in from rail position 0, like getRailProgress.
    const FLYING_IN: StationRange[] = [
      { id: "a", flightStart: 0, flightEnd: 0.25, dwellEnd: 0.5 },
      { id: "b", flightStart: 0.5, flightEnd: 0.75, dwellEnd: 1 },
    ];
    const POSITIONS = [0.5, 1];

    it("fades out at rail 0, then in at the first station", () => {
      expect(read(0, FLYING_IN, POSITIONS)).toEqual({
        railProgress: 0,
        opacity: 1,
      });
      expect(read(0.0625, FLYING_IN, POSITIONS)).toEqual({
        railProgress: 0,
        opacity: 0.5,
      });
      expect(read(0.125, FLYING_IN, POSITIONS)).toEqual({
        railProgress: 0.5,
        opacity: 0,
      });
      expect(read(0.25, FLYING_IN, POSITIONS)).toEqual({
        railProgress: 0.5,
        opacity: 1,
      });
    });
  });

  describe("edges", () => {
    it("clamps progress below 0 and above 1", () => {
      expect(read(-1)).toEqual(read(0));
      expect(read(2)).toEqual(read(1));
    });

    it("works with a single station", () => {
      const only: StationRange[] = [
        { id: "a", flightStart: 0, flightEnd: 0, dwellEnd: 1 },
      ];
      expect(read(0.5, only, [0.75])).toEqual({
        railProgress: 0.75,
        opacity: 1,
      });
    });
  });

  describe("out parameter", () => {
    it("writes into `out` and returns it", () => {
      const out = createReducedRail();
      const result = getReducedRail(0.3125, RANGES, RAIL_POSITIONS, out);
      expect(result).toBe(out);
      expect(out).toEqual({ railProgress: 0, opacity: 0.5 });
    });

    it("overwrites both fields of a reused object", () => {
      const out = { railProgress: 99, opacity: 99 };
      getReducedRail(0.125, RANGES, RAIL_POSITIONS, out);
      expect(out).toEqual({ railProgress: 0, opacity: 1 });
    });
  });

  describe("errors", () => {
    it("throws a RangeError naming both lengths when they differ", () => {
      expect(() => read(0.5, RANGES, [0, 1])).toThrow(RangeError);
      expect(() => read(0.5, RANGES, [0, 1])).toThrow(/3.*2/);
    });
  });

  // Steps of 1/1024 are exact, so the sweep lands on every boundary.
  describe("over the whole journey", () => {
    const SWEEP = Array.from({ length: 1025 }, (_, i) => i / 1024);

    it("only ever sits exactly on a station: no continuous flight", () => {
      for (const progress of SWEEP) {
        expect(RAIL_POSITIONS).toContain(read(progress).railProgress);
      }
    });

    it("keeps opacity within 0–1", () => {
      for (const progress of SWEEP) {
        const { opacity } = read(progress);
        expect(opacity).toBeGreaterThanOrEqual(0);
        expect(opacity).toBeLessThanOrEqual(1);
      }
    });

    it("only changes station while almost fully faded out", () => {
      // One step is 1/1024 of a flight 0.25 wide: opacity moves by about 0.004.
      for (let i = 1; i < SWEEP.length; i++) {
        const before = read(SWEEP[i - 1]);
        const after = read(SWEEP[i]);
        if (before.railProgress !== after.railProgress) {
          expect(before.opacity).toBeLessThan(0.01);
          expect(after.opacity).toBeLessThan(0.01);
        }
      }
    });

    it("never moves backwards", () => {
      for (let i = 1; i < SWEEP.length; i++) {
        expect(read(SWEEP[i]).railProgress).toBeGreaterThanOrEqual(
          read(SWEEP[i - 1]).railProgress,
        );
      }
    });
  });
});
