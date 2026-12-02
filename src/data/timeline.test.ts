import { describe, expect, it } from "vitest";
import { getFinalState } from "@/lib/timeline/dwell";
import { getDwellSequence, STATION_WEIGHTS } from "./timeline";

const FIRST = STATION_WEIGHTS[0];
const LAST = STATION_WEIGHTS[STATION_WEIGHTS.length - 1];

describe("dwell sequences", () => {
  describe("continuity with the flights", () => {
    // A flight always draws the path, so a dwell must pick the line up as
    // the path and hand it back as the path, or it jumps at the seams.

    it.each(STATION_WEIGHTS.filter(({ flight }) => flight > 0))(
      "$id starts on the path, coming in from a flight",
      ({ id }) => {
        expect(getDwellSequence(id).from).toBe("path");
      },
    );

    it.each(STATION_WEIGHTS.slice(0, -1))(
      "$id ends on the path, going out on a flight",
      ({ id }) => {
        expect(getFinalState(getDwellSequence(id))).toBe("path");
      },
    );
  });

  describe("the two ends of the journey", () => {
    it("opens on the globe", () => {
      expect(getDwellSequence(FIRST.id).from).toBe("globe");
    });

    it("closes on the calligraphy, the last station's shape", () => {
      expect(getFinalState(getDwellSequence(LAST.id))).toBe("shape");
    });

    it("passes through the globe before the calligraphy", () => {
      const states = getDwellSequence(LAST.id).steps.map(({ to }) => to);
      const globe = states.indexOf("globe");

      expect(globe).not.toBe(-1);
      expect(states.lastIndexOf("shape")).toBeGreaterThan(globe);
    });
  });

  describe("stations in between", () => {
    const MIDDLE = STATION_WEIGHTS.slice(1, -1);

    it.each(MIDDLE)("$id forms its shape", ({ id }) => {
      const states = getDwellSequence(id).steps.map(({ to }) => to);

      expect(states).toContain("shape");
    });

    it.each(MIDDLE)("$id never shows the globe", ({ id }) => {
      const { from, steps } = getDwellSequence(id);

      expect(from).not.toBe("globe");
      expect(steps.map(({ to }) => to)).not.toContain("globe");
    });

    it("share one default sequence", () => {
      const sequences = new Set(MIDDLE.map(({ id }) => getDwellSequence(id)));

      expect(sequences.size).toBe(1);
    });
  });

  describe("weights", () => {
    it.each(STATION_WEIGHTS)("$id has only valid step weights", ({ id }) => {
      for (const { weight } of getDwellSequence(id).steps) {
        expect(weight).toBeGreaterThanOrEqual(0);
        expect(Number.isFinite(weight)).toBe(true);
      }
    });

    it.each(STATION_WEIGHTS)("$id has a total weight above 0", ({ id }) => {
      const total = getDwellSequence(id).steps.reduce(
        (sum, { weight }) => sum + weight,
        0,
      );

      expect(total).toBeGreaterThan(0);
    });
  });

  describe("cloud between states", () => {
    // Swapping one drawing for another straight away would show; the cloud
    // covers it, and is when the line width can change unseen.

    it.each(STATION_WEIGHTS)(
      "$id never changes drawing without passing through the cloud",
      ({ id }) => {
        const { from, steps } = getDwellSequence(id);
        let previous = from;

        for (const { to } of steps) {
          const isHold = to === previous;
          const touchesCloud = to === "cloud" || previous === "cloud";

          expect(isHold || touchesCloud).toBe(true);
          previous = to;
        }
      },
    );
  });
});
