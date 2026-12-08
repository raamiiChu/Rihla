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
    expect(mixOf("path", "path", 0)).toEqual({ source: "path", brightness: 1 });
  });

  it("fades the path out on its way to the cloud", () => {
    expect(mixOf("path", "cloud", 0.25)).toEqual({
      source: "path",
      brightness: 0.75,
    });
  });

  it("fades the shape in from the cloud", () => {
    expect(mixOf("cloud", "shape", 0.25)).toEqual({
      source: "shape",
      brightness: 0.25,
    });
  });

  it("holds the shape at full brightness", () => {
    expect(mixOf("shape", "shape", 0.5)).toEqual({
      source: "shape",
      brightness: 1,
    });
  });

  it("fades the shape out, then the path back in", () => {
    expect(mixOf("shape", "cloud", 0.75)).toEqual({
      source: "shape",
      brightness: 0.25,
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

  it("is dark with no source between dark states", () => {
    const dark = { source: null, brightness: 0 };
    expect(mixOf("globe", "globe", 0.5)).toEqual(dark);
    expect(mixOf("globe", "cloud", 0.5)).toEqual(dark);
    expect(mixOf("cloud", "globe", 0.5)).toEqual(dark);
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
