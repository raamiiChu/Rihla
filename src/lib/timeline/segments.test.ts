import { describe, expect, it } from "vitest";
import {
  createSegmentPosition,
  getSegmentPosition,
  type SegmentPosition,
} from "./segments";

// Weights summing to 4, so every boundary is a round fraction:
// segment 0 [0, 0.25), segment 1 [0.25, 0.5), segment 2 [0.5, 1].
const WEIGHTS = [1, 1, 2];

const expectPosition = (actual: SegmentPosition, index: number, t: number) => {
  expect(actual.index).toBe(index);
  expect(actual.t).toBeCloseTo(t, 10);
};

const positionAt = (weights: readonly number[], t: number) =>
  getSegmentPosition(weights, t, createSegmentPosition());

describe("getSegmentPosition", () => {
  describe("boundaries", () => {
    it.each([
      { t: 0.125, index: 0, fraction: 0.5 },
      { t: 0.375, index: 1, fraction: 0.5 },
      { t: 0.75, index: 2, fraction: 0.5 },
      { t: 0.625, index: 2, fraction: 0.25 },
    ])(
      "finds the segment and the fraction through it at t = $t",
      ({ t, index, fraction }) => {
        expectPosition(positionAt(WEIGHTS, t), index, fraction);
      },
    );

    it.each([
      { t: 0.25, index: 1 },
      { t: 0.5, index: 2 },
    ])("puts the boundary at t = $t in the next segment", ({ t, index }) => {
      expectPosition(positionAt(WEIGHTS, t), index, 0);
    });

    it("puts t = 0 at the start of the first segment", () => {
      expectPosition(positionAt(WEIGHTS, 0), 0, 0);
    });

    it("puts t = 1 at the end of the last segment", () => {
      expectPosition(positionAt(WEIGHTS, 1), 2, 1);
    });

    it("treats a single segment as t itself", () => {
      expectPosition(positionAt([3], 0.4), 0, 0.4);
    });

    it("depends only on the ratios between weights", () => {
      const scaled = WEIGHTS.map((weight) => weight * 7);

      for (const t of [0, 0.1, 0.25, 0.4, 0.5, 0.9, 1]) {
        const expected = positionAt(WEIGHTS, t);
        expectPosition(positionAt(scaled, t), expected.index, expected.t);
      }
    });
  });

  describe("zero weights", () => {
    it("skips a zero-weight segment in the middle", () => {
      // Segment 1 has no length: 0.5 is both its start and its end.
      const weights = [1, 0, 1];

      expectPosition(positionAt(weights, 0.25), 0, 0.5);
      expectPosition(positionAt(weights, 0.5), 2, 0);
      expectPosition(positionAt(weights, 0.75), 2, 0.5);
    });

    it("skips a zero-weight segment at the start", () => {
      expectPosition(positionAt([0, 1], 0), 1, 0);
    });

    it("reports a zero-weight last segment as finished at t = 1", () => {
      // An instant change at the very end has already happened by t = 1.
      expectPosition(positionAt([1, 0], 1), 1, 1);
      expectPosition(positionAt([1, 0, 0], 1), 2, 1);
    });

    it("keeps t just below 1 out of a zero-weight last segment", () => {
      expectPosition(positionAt([1, 0], 0.999), 0, 0.999);
    });

    it.each([0, 0.5, 1])(
      "puts everything at the end when every weight is 0 (t = %f)",
      (t) => {
        const position = positionAt([0, 0], t);

        expectPosition(position, 1, 1);
        expect(Number.isNaN(position.t)).toBe(false);
      },
    );

    it("never stops part-way through a zero-weight segment", () => {
      const weights = [1, 0, 2, 0, 1];

      for (let i = 0; i <= 100; i++) {
        const { index, t } = positionAt(weights, i / 100);

        if (weights[index] === 0) {
          expect(t).toBe(1);
        }
      }
    });
  });

  describe("sweeping t", () => {
    it("only moves forward as t grows", () => {
      const weights = [1, 0, 2, 3, 0];
      let previous = { index: 0, t: 0 };

      for (let i = 0; i <= 200; i++) {
        const { index, t } = positionAt(weights, i / 200);
        const isForward =
          index > previous.index ||
          (index === previous.index && t >= previous.t);

        expect(isForward).toBe(true);
        previous = { index, t };
      }
    });

    it("keeps t within 0–1 and the index within the segments", () => {
      for (let i = 0; i <= 100; i++) {
        const { index, t } = positionAt(WEIGHTS, i / 100);

        expect(index).toBeGreaterThanOrEqual(0);
        expect(index).toBeLessThan(WEIGHTS.length);
        expect(t).toBeGreaterThanOrEqual(0);
        expect(t).toBeLessThanOrEqual(1);
      }
    });
  });

  describe("input", () => {
    it.each([
      { t: -0.5, index: 0, fraction: 0 },
      { t: 1.5, index: 2, fraction: 1 },
    ])("clamps t = $t into 0–1", ({ t, index, fraction }) => {
      expectPosition(positionAt(WEIGHTS, t), index, fraction);
    });

    it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])(
      "throws on a weight of %f",
      (weight) => {
        expect(() => positionAt([1, weight], 0.5)).toThrow(RangeError);
      },
    );

    it("throws on an empty weights array", () => {
      expect(() => positionAt([], 0.5)).toThrow(RangeError);
    });
  });

  describe("out", () => {
    it("writes into out and returns the same object", () => {
      const out = createSegmentPosition();
      const result = getSegmentPosition(WEIGHTS, 0.75, out);

      expect(result).toBe(out);
      expectPosition(out, 2, 0.5);
    });

    it("overwrites what out held before", () => {
      const out = createSegmentPosition();

      getSegmentPosition(WEIGHTS, 0.75, out);
      getSegmentPosition(WEIGHTS, 0.125, out);

      expectPosition(out, 0, 0.5);
    });
  });
});
