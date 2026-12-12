import { describe, expect, it } from "vitest";
import type { LineState } from "@/lib/timeline/dwell";
import type { LineTransition } from "@/lib/timeline/line";
import { createLineMix, getLineMix, type LineMix } from "./mix";

const transition = (
  from: LineState,
  to: LineState,
  t: number,
): LineTransition => ({ stationIndex: 0, from, to, t });

const mixOf = (
  from: LineState,
  to: LineState,
  t: number,
  hasShape = true,
): LineMix => getLineMix(transition(from, to, t), hasShape, createLineMix());

describe("getLineMix", () => {
  it("returns out itself", () => {
    const out = createLineMix();
    expect(getLineMix(transition("path", "path", 0), true, out)).toBe(out);
  });

  it("draws the path at full brightness in a flight", () => {
    expect(mixOf("path", "path", 0)).toEqual({
      source: "path",
      brightness: 1,
    });
  });

  it("fades the path out on its way to the cloud", () => {
    expect(mixOf("path", "cloud", 0.25)).toEqual({
      source: "path",
      brightness: 0.75,
    });
  });

  it("fades the shape in only at the end of the step from the cloud", () => {
    expect(mixOf("cloud", "shape", 0.25)).toEqual({
      source: "shape",
      brightness: 0,
    });
    expect(mixOf("cloud", "shape", 0.9).brightness).toBeCloseTo(0.5, 6);
    expect(mixOf("cloud", "shape", 1).brightness).toBe(1);
  });

  it("holds the shape at full brightness", () => {
    expect(mixOf("shape", "shape", 0.5)).toEqual({
      source: "shape",
      brightness: 1,
    });
  });

  it("fades the shape out, then the path back in", () => {
    expect(mixOf("shape", "cloud", 0.1).brightness).toBeCloseTo(0.5, 6);
    expect(mixOf("shape", "cloud", 0.75)).toEqual({
      source: "shape",
      brightness: 0,
    });
    expect(mixOf("cloud", "path", 0.75)).toEqual({
      source: "path",
      brightness: 0.75,
    });
  });

  it("keeps the lit end's points at the dark end of a fade", () => {
    // Fully faded, but still the right points: no jump while dark.
    expect(mixOf("path", "cloud", 1)).toEqual({
      source: "path",
      brightness: 0,
    });
    expect(mixOf("cloud", "shape", 0)).toEqual({
      source: "shape",
      brightness: 0,
    });
  });

  it("draws the globe's route at full brightness while it holds", () => {
    expect(mixOf("globe", "globe", 0.5)).toEqual({
      source: "globe",
      brightness: 1,
    });
  });

  it("fades the globe out to the cloud and in from it", () => {
    expect(mixOf("globe", "cloud", 0.25)).toEqual({
      source: "globe",
      brightness: 0.75,
    });
    expect(mixOf("cloud", "globe", 0.75)).toEqual({
      source: "globe",
      brightness: 0.75,
    });
  });

  it("keeps the globe's points at the dark end of a fade", () => {
    expect(mixOf("globe", "cloud", 1)).toEqual({
      source: "globe",
      brightness: 0,
    });
  });

  it("is dark with no source between dark states", () => {
    expect(mixOf("cloud", "cloud", 0.5)).toEqual({
      source: null,
      brightness: 0,
    });
  });

  it("switches source halfway from the globe to the path", () => {
    expect(mixOf("globe", "path", 0.25).source).toBe("globe");
    expect(mixOf("globe", "path", 0.5).source).toBe("path");
  });

  it("treats the shape as dark when the station has none", () => {
    const dark = { source: null, brightness: 0 };
    expect(mixOf("cloud", "shape", 0.5, false)).toEqual(dark);
    expect(mixOf("shape", "shape", 0.5, false)).toEqual(dark);
    expect(mixOf("path", "cloud", 0.25, false)).toEqual({
      source: "path",
      brightness: 0.75,
    });
  });

  it("switches source halfway between two different lit states", () => {
    expect(mixOf("path", "shape", 0.25)).toEqual({
      source: "path",
      brightness: 1,
    });
    expect(mixOf("path", "shape", 0.5)).toEqual({
      source: "shape",
      brightness: 1,
    });
  });

  it("fades out a lit state into a shape the station lacks", () => {
    // The shape is dark here, so it behaves as the cloud would.
    expect(mixOf("path", "shape", 0.75, false)).toEqual({
      source: "path",
      brightness: 0.25,
    });
  });
});
