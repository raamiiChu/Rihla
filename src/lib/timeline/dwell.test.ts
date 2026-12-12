import { describe, expect, it } from "vitest";
import {
  compileDwellSequence,
  type DwellSequence,
  getSettleFraction,
} from "./dwell";

describe("DwellSequence", () => {
  it("rejects an empty list of steps at compile time", () => {
    // Checked by `tsc`, not by Vitest: if an empty list were allowed, the
    // directive below would be unused and the type check would fail.
    const empty: DwellSequence = {
      from: "path",
      // @ts-expect-error A dwell needs at least one step.
      steps: [],
    };

    expect(empty.steps).toHaveLength(0);
  });
});

describe("compileDwellSequence", () => {
  const SEQUENCE: DwellSequence = {
    from: "path",
    steps: [
      { to: "cloud", weight: 1 },
      { to: "shape", weight: 1.5 },
      { to: "shape", weight: 3 },
      { to: "cloud", weight: 0 },
      { to: "path", weight: 1 },
    ],
  };

  it("lists the starting state, then where each step goes", () => {
    expect(compileDwellSequence(SEQUENCE).states).toEqual([
      "path",
      "cloud",
      "shape",
      "shape",
      "cloud",
      "path",
    ]);
  });

  it("lists each step's weight in order, zeros included", () => {
    expect(compileDwellSequence(SEQUENCE).weights).toEqual([1, 1.5, 3, 0, 1]);
  });

  it("always has one more state than weights", () => {
    const { states, weights } = compileDwellSequence(SEQUENCE);

    expect(states).toHaveLength(weights.length + 1);
  });

  it("handles a single step", () => {
    expect(
      compileDwellSequence({
        from: "globe",
        steps: [{ to: "globe", weight: 2 }],
      }),
    ).toEqual({ states: ["globe", "globe"], weights: [2] });
  });

  it("ends on where the last step goes", () => {
    expect(compileDwellSequence(SEQUENCE).states.at(-1)).toBe("path");
  });
});

describe("getSettleFraction", () => {
  const settle = (sequence: DwellSequence) =>
    getSettleFraction(compileDwellSequence(sequence));

  it("settles at the start of the first hold", () => {
    // Weights 1 + 1 before the hold, out of 8.
    expect(
      settle({
        from: "path",
        steps: [
          { to: "cloud", weight: 1 },
          { to: "shape", weight: 1 },
          { to: "shape", weight: 4 },
          { to: "cloud", weight: 1 },
          { to: "path", weight: 1 },
        ],
      }),
    ).toBe(0.25);
  });

  it("settles at 0 when the dwell opens on a hold", () => {
    expect(
      settle({
        from: "globe",
        steps: [
          { to: "globe", weight: 3 },
          { to: "cloud", weight: 1 },
        ],
      }),
    ).toBe(0);
  });

  it("takes the first of several holds", () => {
    // Weights 1 + 1 before the first hold, out of 16.
    expect(
      settle({
        from: "path",
        steps: [
          { to: "cloud", weight: 1 },
          { to: "globe", weight: 1 },
          { to: "globe", weight: 2 },
          { to: "cloud", weight: 4 },
          { to: "shape", weight: 4 },
          { to: "shape", weight: 4 },
        ],
      }),
    ).toBe(0.125);
  });

  it("settles at 0 when nothing holds", () => {
    expect(
      settle({
        from: "path",
        steps: [
          { to: "cloud", weight: 1 },
          { to: "path", weight: 1 },
        ],
      }),
    ).toBe(0);
  });

  it("settles at 0 when every weight is 0", () => {
    expect(
      settle({
        from: "path",
        steps: [
          { to: "shape", weight: 0 },
          { to: "shape", weight: 0 },
        ],
      }),
    ).toBe(0);
  });

  it("passes over zero-weight steps before the hold", () => {
    // Weights 0 + 2 before the hold, out of 8.
    expect(
      settle({
        from: "path",
        steps: [
          { to: "cloud", weight: 0 },
          { to: "shape", weight: 2 },
          { to: "shape", weight: 6 },
        ],
      }),
    ).toBe(0.25);
  });
});
