import { describe, expect, it } from "vitest";
import type { CompiledDwell, LineState } from "./dwell";
import {
  createGlobeCamera,
  createLineTransition,
  getGlobeCamera,
  getLineTransition,
  getLitFraction,
  getScatterAmount,
  getStateWeight,
  type LineTransition,
} from "./line";
import { getStationIndex, type StationRange } from "./stations";

// a dwells [0, 0.25); b flies [0.25, 0.375) and dwells [0.375, 0.625);
// c flies [0.625, 0.75) and dwells [0.75, 1]. Every boundary is a power-of-two
// fraction, so remapping onto a dwell is exact: with 0.2 and 0.15, say,
// (0.15 - 0) / 0.2 gives 0.7499999…, and a progress meant to sit on a step
// boundary lands just inside the step before.
const RANGES: StationRange[] = [
  { id: "a", flightStart: 0, flightEnd: 0, dwellEnd: 0.25 },
  { id: "b", flightStart: 0.25, flightEnd: 0.375, dwellEnd: 0.625 },
  { id: "c", flightStart: 0.625, flightEnd: 0.75, dwellEnd: 1 },
];

// Weights chosen so every step boundary is a round fraction of the dwell.
const DWELLS: CompiledDwell[] = [
  // Local 0–0.5 holds the globe, 0.5–0.75 to the cloud, 0.75–1 to the path.
  { states: ["globe", "globe", "cloud", "path"], weights: [2, 1, 1] },
  // Local boundaries at 1/8, 2/8, 6/8 and 7/8.
  {
    states: ["path", "cloud", "shape", "shape", "cloud", "path"],
    weights: [1, 1, 4, 1, 1],
  },
  // Local 0–0.25 to the cloud, 0.25–0.5 to the shape, 0.5–1 holds it.
  { states: ["path", "cloud", "shape", "shape"], weights: [1, 1, 2] },
];

const SWEEP = Array.from({ length: 1001 }, (_, i) => i / 1000);

const transitionAt = (progress: number) =>
  getLineTransition(progress, RANGES, DWELLS, createLineTransition());

const expectTransition = (actual: LineTransition, expected: LineTransition) => {
  expect(actual.stationIndex).toBe(expected.stationIndex);
  expect(actual.from).toBe(expected.from);
  expect(actual.to).toBe(expected.to);
  expect(actual.t).toBeCloseTo(expected.t, 6);
};

describe("getLineTransition", () => {
  describe("flights", () => {
    it.each([
      { progress: 0.25, stationIndex: 1 },
      { progress: 0.3125, stationIndex: 1 },
      { progress: 0.6875, stationIndex: 2 },
    ])(
      "holds the path in the flight at $progress",
      ({ progress, stationIndex }) => {
        expectTransition(transitionAt(progress), {
          stationIndex,
          from: "path",
          to: "path",
          t: 0,
        });
      },
    );
  });

  describe("dwells", () => {
    const CASES: {
      name: string;
      progress: number;
      expected: LineTransition;
    }[] = [
      {
        name: "the start, on the globe",
        progress: 0,
        expected: { stationIndex: 0, from: "globe", to: "globe", t: 0 },
      },
      {
        name: "half-way through a hold",
        progress: 0.0625,
        expected: { stationIndex: 0, from: "globe", to: "globe", t: 0.5 },
      },
      {
        name: "a step boundary, which starts the next step",
        progress: 0.1875,
        expected: { stationIndex: 0, from: "cloud", to: "path", t: 0 },
      },
      {
        name: "an arrival",
        progress: 0.375,
        expected: { stationIndex: 1, from: "path", to: "cloud", t: 0 },
      },
      {
        name: "half-way through the first step",
        progress: 0.390625,
        expected: { stationIndex: 1, from: "path", to: "cloud", t: 0.5 },
      },
      {
        name: "the middle of the shape's hold",
        progress: 0.5,
        expected: { stationIndex: 1, from: "shape", to: "shape", t: 0.5 },
      },
      {
        name: "the start of the last dwell's hold",
        progress: 0.875,
        expected: { stationIndex: 2, from: "shape", to: "shape", t: 0 },
      },
      {
        name: "the end",
        progress: 1,
        expected: { stationIndex: 2, from: "shape", to: "shape", t: 1 },
      },
    ];

    it.each(CASES)("$name ($progress)", ({ progress, expected }) => {
      expectTransition(transitionAt(progress), expected);
    });
  });

  describe("out of range", () => {
    it("clamps progress below 0 to the start", () => {
      expectTransition(transitionAt(-0.5), {
        stationIndex: 0,
        from: "globe",
        to: "globe",
        t: 0,
      });
    });

    it("clamps progress above 1 to the end", () => {
      expectTransition(transitionAt(1.5), {
        stationIndex: 2,
        from: "shape",
        to: "shape",
        t: 1,
      });
    });
  });

  describe("seams", () => {
    it.each([1, 2])("picks up the path on arrival at station %i", (i) => {
      const { flightEnd } = RANGES[i];
      const before = transitionAt(flightEnd - 1e-9);
      const after = transitionAt(flightEnd);

      expect(before.to).toBe("path");
      expect(after.from).toBe("path");
      expect(after.t).toBeCloseTo(0, 6);
    });

    it("hands the path back just before the next flight", () => {
      const before = transitionAt(RANGES[1].dwellEnd - 1e-9);

      expect(before.to).toBe("path");
      expect(before.t).toBeCloseTo(1, 6);
    });
  });

  describe("properties", () => {
    it("agrees with getStationIndex", () => {
      for (const progress of SWEEP) {
        expect(transitionAt(progress).stationIndex).toBe(
          getStationIndex(progress, RANGES),
        );
      }
    });

    it("keeps t within 0–1", () => {
      for (const progress of SWEEP) {
        const { t } = transitionAt(progress);

        expect(t).toBeGreaterThanOrEqual(0);
        expect(t).toBeLessThanOrEqual(1);
      }
    });

    it("only ever reports states from the station's own sequence", () => {
      for (const progress of SWEEP) {
        const { stationIndex, from, to } = transitionAt(progress);
        const { states } = DWELLS[stationIndex];

        expect(states).toContain(from);
        expect(states).toContain(to);
      }
    });
  });

  describe("out", () => {
    it("writes into out and returns the same object", () => {
      const out = createLineTransition();
      const result = getLineTransition(0.5, RANGES, DWELLS, out);

      expect(result).toBe(out);
      expectTransition(out, {
        stationIndex: 1,
        from: "shape",
        to: "shape",
        t: 0.5,
      });
    });

    it("overwrites every field, going from a dwell to a flight", () => {
      const out = createLineTransition();

      getLineTransition(0.5, RANGES, DWELLS, out);
      getLineTransition(0.6875, RANGES, DWELLS, out);

      expectTransition(out, {
        stationIndex: 2,
        from: "path",
        to: "path",
        t: 0,
      });
    });
  });
});

describe("getStateWeight", () => {
  const transition = (
    from: LineState,
    to: LineState,
    t: number,
  ): LineTransition => ({ stationIndex: 0, from, to, t });

  it("is 1 while holding the state and 0 while holding another", () => {
    expect(getStateWeight(transition("globe", "globe", 0.5), "globe")).toBe(1);
    expect(getStateWeight(transition("path", "path", 0.5), "globe")).toBe(0);
  });

  it("falls from 1 to 0 as the state is left", () => {
    expect(getStateWeight(transition("globe", "cloud", 0), "globe")).toBe(1);
    expect(getStateWeight(transition("globe", "cloud", 0.25), "globe")).toBe(
      0.75,
    );
    expect(getStateWeight(transition("globe", "cloud", 1), "globe")).toBe(0);
  });

  it("rises from 0 to 1 as the state is entered", () => {
    expect(getStateWeight(transition("cloud", "globe", 0), "globe")).toBe(0);
    expect(getStateWeight(transition("cloud", "globe", 0.25), "globe")).toBe(
      0.25,
    );
    expect(getStateWeight(transition("cloud", "globe", 1), "globe")).toBe(1);
  });

  it("is 0 across two other states", () => {
    expect(getStateWeight(transition("path", "cloud", 0.5), "globe")).toBe(0);
  });
});

describe("getLitFraction", () => {
  const transition = (
    from: LineState,
    to: LineState,
    t: number,
  ): LineTransition => ({ stationIndex: 0, from, to, t });

  it("is 0 on the way in and 1 on the way out", () => {
    expect(getLitFraction(transition("cloud", "globe", 1), 0.5)).toBe(0);
    expect(getLitFraction(transition("globe", "cloud", 0), 0.5)).toBe(1);
  });

  it("lights up along the first span of the hold, then stays lit", () => {
    expect(getLitFraction(transition("globe", "globe", 0), 0.5)).toBe(0);
    // Halfway through the span, smoothstep is 0.5.
    expect(getLitFraction(transition("globe", "globe", 0.25), 0.5)).toBe(0.5);
    expect(getLitFraction(transition("globe", "globe", 0.5), 0.5)).toBe(1);
    expect(getLitFraction(transition("globe", "globe", 1), 0.5)).toBe(1);
  });

  it("throws on a span that is not positive", () => {
    expect(() => getLitFraction(transition("globe", "globe", 0), 0)).toThrow(
      RangeError,
    );
  });
});

describe("getScatterAmount", () => {
  const transition = (
    from: LineState,
    to: LineState,
    t: number,
  ): LineTransition => ({ stationIndex: 0, from, to, t });

  it("grows over the step that leaves the globe", () => {
    expect(getScatterAmount(transition("globe", "cloud", 0.25))).toBe(0.25);
  });

  it("shrinks over the step that enters the globe", () => {
    expect(getScatterAmount(transition("cloud", "globe", 0.25))).toBe(0.75);
  });

  it("is 0 while holding and elsewhere", () => {
    expect(getScatterAmount(transition("globe", "globe", 0.5))).toBe(0);
    expect(getScatterAmount(transition("path", "cloud", 0.5))).toBe(0);
  });
});

describe("getGlobeCamera", () => {
  const camera = (from: LineState, to: LineState, t: number) =>
    getGlobeCamera({ stationIndex: 0, from, to, t }, createGlobeCamera());

  it("eases to the arrival framing while the line becomes a cloud", () => {
    expect(camera("path", "cloud", 0.25)).toEqual({
      shape: 0.75,
      dive: 0,
      arrival: 1,
    });
  });

  it("comes in from the arrival framing as the globe arrives", () => {
    expect(camera("cloud", "globe", 0.25)).toEqual({
      shape: 0,
      dive: 0,
      arrival: 0.75,
    });
  });

  it("keeps the globe's own framing while it holds", () => {
    expect(camera("globe", "globe", 0.5)).toEqual({
      shape: 0,
      dive: 0,
      arrival: 0,
    });
  });

  it("goes down as the globe is left and eases back after the cloud forms", () => {
    expect(camera("globe", "cloud", 0.5)).toEqual({
      shape: 0,
      dive: 0.5,
      arrival: 0,
    });
    expect(camera("cloud", "path", 0.25)).toEqual({
      shape: 0.25,
      dive: 1,
      arrival: 0,
    });
  });

  it("is the shapes' framing in a flight or a shape", () => {
    expect(camera("path", "path", 0.5)).toEqual({
      shape: 1,
      dive: 0,
      arrival: 0,
    });
    expect(camera("shape", "cloud", 0.5)).toEqual({
      shape: 1,
      dive: 0,
      arrival: 0,
    });
  });
});
