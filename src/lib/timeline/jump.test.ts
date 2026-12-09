import { describe, expect, it } from "vitest";
import { STATION_RANGES } from "@/data/timeline";
import { getJumpMode, type JumpMode } from "./jump";
import { getDwellingStationIndex, type StationRange } from "./stations";

// Five stations on eighths and sixteenths, so every boundary is exact.
const RANGES: StationRange[] = [
  { id: "a", flightStart: 0, flightEnd: 0, dwellEnd: 0.125 },
  { id: "b", flightStart: 0.125, flightEnd: 0.25, dwellEnd: 0.375 },
  { id: "c", flightStart: 0.375, flightEnd: 0.5, dwellEnd: 0.625 },
  { id: "d", flightStart: 0.625, flightEnd: 0.75, dwellEnd: 0.875 },
  { id: "e", flightStart: 0.875, flightEnd: 0.9375, dwellEnd: 1 },
];

const MOTION = { prefersReducedMotion: false };
const REDUCED = { prefersReducedMotion: true };

/** Expects one mode per target, a to e, from `progress`. */
const expectModes = (
  progress: number,
  options: typeof MOTION,
  expected: readonly JumpMode[],
) => {
  const actual = RANGES.map((_, target) =>
    getJumpMode(progress, target, RANGES, options),
  );
  expect(actual).toEqual(expected);
};

describe("getJumpMode", () => {
  describe("dwelling", () => {
    it("stays put for its own station, flies one away and masks two away", () => {
      expectModes(0.5625, MOTION, ["masked", "fly", "none", "fly", "masked"]);
    });

    it("counts as dwelling from the very arrival", () => {
      expectModes(0.5, MOTION, ["masked", "fly", "none", "fly", "masked"]);
    });

    it("counts as dwelling at the last moment before the next flight", () => {
      expectModes(0.609375, MOTION, ["masked", "fly", "none", "fly", "masked"]);
    });

    it("dwells at the first station at progress 0", () => {
      expectModes(0, MOTION, ["none", "fly", "masked", "masked", "masked"]);
    });

    it("dwells at the last station at progress 1", () => {
      expectModes(1, MOTION, ["masked", "masked", "masked", "fly", "none"]);
    });
  });

  describe("in a flight", () => {
    it("flies on to the station ahead or back to the one just left", () => {
      expectModes(0.4375, MOTION, ["masked", "fly", "fly", "masked", "masked"]);
    });

    it("is already in the flight at its very start", () => {
      // Only the neighbours: at exactly b's dwellEnd, whether going back to a
      // crosses b's whole dwell is a boundary either answer can defend.
      expect(getJumpMode(0.375, 1, RANGES, MOTION)).toBe("fly");
      expect(getJumpMode(0.375, 2, RANGES, MOTION)).toBe("fly");
      expect(getJumpMode(0.375, 3, RANGES, MOTION)).toBe("masked");
    });

    it("masks a jump past the station being flown to", () => {
      // Flying to c, d is 1.5 away: c's whole dwell lies on the way.
      expect(getJumpMode(0.4375, 3, RANGES, MOTION)).toBe("masked");
    });

    it("works in the last flight", () => {
      expectModes(0.90625, MOTION, [
        "masked",
        "masked",
        "masked",
        "fly",
        "fly",
      ]);
    });
  });

  describe("with reduced motion", () => {
    it("masks every jump while dwelling, and still stays put", () => {
      expectModes(0.5625, REDUCED, [
        "masked",
        "masked",
        "none",
        "masked",
        "masked",
      ]);
    });

    it("masks even the station being flown to", () => {
      expectModes(0.4375, REDUCED, [
        "masked",
        "masked",
        "masked",
        "masked",
        "masked",
      ]);
    });
  });

  describe("clamping", () => {
    it("treats progress below 0 as 0", () => {
      expectModes(-0.5, MOTION, ["none", "fly", "masked", "masked", "masked"]);
    });

    it("treats progress above 1 as 1", () => {
      expectModes(1.5, MOTION, ["masked", "masked", "masked", "fly", "none"]);
    });
  });

  describe("errors", () => {
    it.each([-1, 5, 1.5, Number.NaN])(
      "throws a RangeError for target %s",
      (target) => {
        expect(() => getJumpMode(0.5, target, RANGES, MOTION)).toThrow(
          RangeError,
        );
      },
    );

    it("names the offending target", () => {
      expect(() => getJumpMode(0.5, 7, RANGES, MOTION)).toThrow(/7/);
    });
  });

  describe("on the shipped timeline", () => {
    const progresses = Array.from({ length: 257 }, (_, i) => i / 256);
    const targets = STATION_RANGES.map((_, i) => i);

    it("stays put exactly when already dwelling at the target", () => {
      for (const progress of progresses) {
        const dwelling = getDwellingStationIndex(progress, STATION_RANGES);
        for (const target of targets) {
          const mode = getJumpMode(progress, target, STATION_RANGES, MOTION);
          expect(
            mode === "none",
            `progress ${progress}, target ${target}`,
          ).toBe(dwelling === target);
        }
      }
    });

    it("never flies with reduced motion", () => {
      for (const progress of progresses) {
        for (const target of targets) {
          expect(
            getJumpMode(progress, target, STATION_RANGES, REDUCED),
          ).not.toBe("fly");
        }
      }
    });
  });
});
