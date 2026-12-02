import { describe, expect, it } from "vitest";
import {
  compileDwellSequence,
  type DwellSequence,
  getFinalState,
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

describe("getFinalState", () => {
  it("is where a single step goes", () => {
    expect(
      getFinalState({ from: "globe", steps: [{ to: "cloud", weight: 1 }] }),
    ).toBe("cloud");
  });

  it("is where the last step goes, not the first", () => {
    expect(
      getFinalState({
        from: "path",
        steps: [
          { to: "cloud", weight: 1 },
          { to: "shape", weight: 1 },
          { to: "cloud", weight: 1 },
          { to: "path", weight: 1 },
        ],
      }),
    ).toBe("path");
  });

  it("is the held state when the dwell ends on a hold", () => {
    expect(
      getFinalState({
        from: "path",
        steps: [
          { to: "shape", weight: 1 },
          { to: "shape", weight: 3 },
        ],
      }),
    ).toBe("shape");
  });

  it("is the starting state when every step holds", () => {
    expect(
      getFinalState({ from: "globe", steps: [{ to: "globe", weight: 2 }] }),
    ).toBe("globe");
  });

  it("ignores the weights, even a zero one at the end", () => {
    expect(
      getFinalState({
        from: "path",
        steps: [
          { to: "cloud", weight: 1 },
          { to: "path", weight: 0 },
        ],
      }),
    ).toBe("path");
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

  it("ends on the sequence's final state", () => {
    expect(compileDwellSequence(SEQUENCE).states.at(-1)).toBe(
      getFinalState(SEQUENCE),
    );
  });
});
