import { describe, expect, it } from "vitest";
import type { DwellSequence } from "./dwell";
import { buildReducedRanges, compileReducedDwell } from "./reduced";
import type { StationRange } from "./stations";

// Every boundary is a multiple of 1/16, so the arithmetic is exact in binary.
// Flights: b 0.25–0.5 (midpoint 0.375), c 0.625–0.875 (midpoint 0.75).
const RANGES: StationRange[] = [
  { id: "a", flightStart: 0, flightEnd: 0, dwellEnd: 0.25 },
  { id: "b", flightStart: 0.25, flightEnd: 0.5, dwellEnd: 0.625 },
  { id: "c", flightStart: 0.625, flightEnd: 0.875, dwellEnd: 1 },
];

describe("buildReducedRanges", () => {
  it("starts each station at its flight's midpoint and ends it at the next's", () => {
    expect(buildReducedRanges(RANGES)).toEqual([
      { id: "a", flightStart: 0, flightEnd: 0, dwellEnd: 0.375 },
      { id: "b", flightStart: 0.375, flightEnd: 0.375, dwellEnd: 0.75 },
      { id: "c", flightStart: 0.75, flightEnd: 0.75, dwellEnd: 1 },
    ]);
  });

  it("has no flights, and leaves no gap and no overlap", () => {
    const reduced = buildReducedRanges(RANGES);
    reduced.forEach((range, i) => {
      expect(range.flightEnd).toBe(range.flightStart);
      if (i > 0) {
        expect(range.flightStart).toBe(reduced[i - 1].dwellEnd);
      }
    });
    expect(reduced[0].flightStart).toBe(0);
    expect(reduced.at(-1)?.dwellEnd).toBe(1);
  });

  it("starts the first station at its own flightStart when it flies in", () => {
    const flyingIn: StationRange[] = [
      { id: "a", flightStart: 0, flightEnd: 0.25, dwellEnd: 0.5 },
      { id: "b", flightStart: 0.5, flightEnd: 0.75, dwellEnd: 1 },
    ];
    expect(buildReducedRanges(flyingIn)[0].flightStart).toBe(0);
  });

  it("keeps the ids in order and handles one station", () => {
    expect(buildReducedRanges(RANGES).map(({ id }) => id)).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(
      buildReducedRanges([
        { id: "a", flightStart: 0, flightEnd: 0, dwellEnd: 1 },
      ]),
    ).toEqual([{ id: "a", flightStart: 0, flightEnd: 0, dwellEnd: 1 }]);
  });
});

describe("compileReducedDwell", () => {
  it("keeps only the hold of a default sequence", () => {
    const sequence: DwellSequence = {
      from: "path",
      steps: [
        { to: "cloud", weight: 1 },
        { to: "shape", weight: 1.5 },
        { to: "shape", weight: 3 },
        { to: "cloud", weight: 1 },
        { to: "path", weight: 1 },
      ],
    };
    expect(compileReducedDwell(sequence)).toEqual({
      states: ["shape", "shape"],
      weights: [3],
    });
  });

  it("keeps a globe hold and drops the cloud and the path", () => {
    expect(
      compileReducedDwell({
        from: "globe",
        steps: [
          { to: "globe", weight: 3 },
          { to: "cloud", weight: 1 },
          { to: "path", weight: 1 },
        ],
      }),
    ).toEqual({ states: ["globe", "globe"], weights: [3] });
  });

  it("cuts between two different holds with a step of weight 0", () => {
    expect(
      compileReducedDwell({
        from: "path",
        steps: [
          { to: "cloud", weight: 1 },
          { to: "globe", weight: 1 },
          { to: "globe", weight: 2 },
          { to: "cloud", weight: 1 },
          { to: "shape", weight: 1.5 },
          { to: "shape", weight: 3 },
        ],
      }),
    ).toEqual({
      states: ["globe", "globe", "shape", "shape"],
      weights: [2, 0, 3],
    });
  });

  it("keeps several holds on one state as they are", () => {
    expect(
      compileReducedDwell({
        from: "shape",
        steps: [
          { to: "shape", weight: 1 },
          { to: "shape", weight: 2 },
        ],
      }),
    ).toEqual({ states: ["shape", "shape", "shape"], weights: [1, 2] });
  });

  it("holds the last state when the sequence has no hold", () => {
    expect(
      compileReducedDwell({
        from: "path",
        steps: [
          { to: "cloud", weight: 1 },
          { to: "shape", weight: 1 },
        ],
      }),
    ).toEqual({ states: ["shape", "shape"], weights: [1] });
  });

  it("never lists a cloud or a path", () => {
    const { states } = compileReducedDwell({
      from: "path",
      steps: [
        { to: "cloud", weight: 1 },
        { to: "shape", weight: 1 },
        { to: "shape", weight: 1 },
        { to: "path", weight: 1 },
      ],
    });
    expect(states).not.toContain("cloud");
    expect(states).not.toContain("path");
  });
});
