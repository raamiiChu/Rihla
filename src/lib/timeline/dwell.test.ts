import { describe, expect, it } from "vitest";
import { type DwellSequence, getFinalState } from "./dwell";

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
