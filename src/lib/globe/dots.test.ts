import { describe, expect, it } from "vitest";
import type { LineState } from "@/lib/timeline/dwell";
import type { LineTransition } from "@/lib/timeline/line";
import {
  createDotMotion,
  createRipple,
  type DotLayout,
  getDotMotion,
  getShapeDotMotion,
  moveDots,
} from "./dots";
import { createScatter } from "./scatter";

const motionAt = (from: LineState, to: LineState, t: number) => {
  const transition: LineTransition = { stationIndex: 0, from, to, t };

  return getDotMotion(transition, createDotMotion());
};

describe("getDotMotion", () => {
  it("shows the whole globe while it holds", () => {
    expect(motionAt("globe", "globe", 0.5)).toEqual({
      from: "land",
      to: "land",
      t: 0,
      visible: 1,
      cloudy: 0,
      bulge: 0,
    });
  });

  it("scatters over the step that leaves the globe", () => {
    expect(motionAt("globe", "cloud", 0.25)).toEqual({
      from: "land",
      to: "cloud",
      t: 0.25,
      visible: 1,
      cloudy: 0.25,
      bulge: 0,
    });
  });

  it("gathers over the step that enters the globe", () => {
    const motion = motionAt("cloud", "globe", 0.25);
    expect(motion.from).toBe("cloud");
    expect(motion.to).toBe("land");
    expect(motion.cloudy).toBe(0.75);
  });

  it("gathers onto the line the cloud becomes, and hands over to it", () => {
    for (const line of ["path", "shape"] as const) {
      expect(motionAt("cloud", line, 0.5)).toMatchObject({
        from: "cloud",
        to: line,
        visible: 1,
        cloudy: 1,
      });
      expect(motionAt("cloud", line, 1).visible).toBe(0);
    }
  });

  it("starts from the line and fades in when the line becomes a cloud", () => {
    expect(motionAt("path", "cloud", 0).visible).toBe(0);
    expect(motionAt("shape", "cloud", 1)).toMatchObject({
      from: "shape",
      to: "cloud",
      visible: 1,
    });
  });

  it("has no dots on the line alone", () => {
    expect(motionAt("path", "path", 0.5).visible).toBe(0);
    expect(motionAt("shape", "shape", 0.5).visible).toBe(0);
  });
});

describe("getShapeDotMotion", () => {
  const at = (from: LineState, to: LineState, t: number) =>
    getShapeDotMotion({ stationIndex: 1, from, to, t }, createDotMotion());

  it("shows the dots on the path while the path fades out", () => {
    expect(at("path", "cloud", 0)).toMatchObject({ visible: 0, bulge: 0 });
    expect(at("path", "cloud", 0.5)).toMatchObject({
      from: "path",
      to: "path",
      t: 0,
      visible: 0.5,
    });
    expect(at("path", "cloud", 1).visible).toBe(1);
  });

  it("scatters and gathers onto the shape in one step, then hands over", () => {
    expect(at("cloud", "shape", 0.5)).toMatchObject({
      from: "path",
      to: "shape",
      t: 0.5,
      visible: 1,
      bulge: 1,
    });
    expect(at("cloud", "shape", 1).visible).toBe(0);
  });

  it("runs the same back, from the shape onto the path", () => {
    expect(at("shape", "cloud", 0.5)).toMatchObject({
      from: "shape",
      to: "path",
      visible: 1,
      bulge: 1,
    });
    expect(at("shape", "cloud", 0).visible).toBe(0);
  });

  it("fades the dots out on the path as it returns", () => {
    expect(at("cloud", "path", 0.25).visible).toBe(0.75);
    expect(at("cloud", "path", 1).visible).toBe(0);
  });

  it("has no dots on the line alone", () => {
    expect(at("shape", "shape", 0.5).visible).toBe(0);
    expect(at("path", "path", 0.5).visible).toBe(0);
  });
});

describe("createRipple", () => {
  // Five dots along the equator, one every 10° of longitude from 0°.
  const land = new Float32Array(
    [0, 10, 20, 30, 40].flatMap((lon) => [
      Math.sin((lon * Math.PI) / 180),
      0,
      Math.cos((lon * Math.PI) / 180),
    ]),
  );
  const scatter = createScatter(5, 0.1, 0.5, 1);

  it("puts the nearest dot at the start of the line and the farthest near the end", () => {
    const { along } = createRipple(land, 0, 0, scatter);
    expect(along[0]).toBe(0);
    expect(along[4]).toBeGreaterThan(along[3]);
    expect(along[4]).toBeLessThan(1);
  });

  it("delays the far dots more than the near ones, give or take a little jitter", () => {
    const { delays } = createRipple(land, 0, 0, scatter);
    expect(delays[4]).toBeGreaterThan(delays[0]);
    for (const delay of delays) {
      expect(delay).toBeGreaterThanOrEqual(0);
      expect(delay).toBeLessThanOrEqual(1);
    }
  });
});

describe("moveDots", () => {
  const land = new Float32Array([1, 0, 0, 0, 1, 0]);
  const scatter = createScatter(2, 0.5, 1, 3);
  const ripple = createRipple(land, 0, 0, scatter);
  const layout: DotLayout = { land, scatter, ripple };
  // Three points; the dots land on the first two only (count 2).
  const line = {
    points: new Float32Array([5, 5, 5, 6, 6, 6, 9, 9, 9]),
    count: 2,
  };
  const lines = { path: line, shape: line };
  const run = (from: LineState, to: LineState, t: number) =>
    moveDots(layout, lines, motionAt(from, to, t), new Float32Array(6));

  it("leaves the land where it is while the globe holds", () => {
    expect(Array.from(run("globe", "globe", 0))).toEqual(Array.from(land));
  });

  it("has every dot in the cloud at the end of the scatter", () => {
    const out = run("globe", "cloud", 1);
    for (let k = 0; k < 6; k++) {
      expect(out[k]).toBeCloseTo(land[k] + scatter.offsets[k], 6);
    }
  });

  it("has every dot on the line at the end of the gather, never past its count", () => {
    const out = run("cloud", "path", 1);
    for (let i = 0; i < 2; i++) {
      for (let k = 0; k < 3; k++) {
        expect([5, 6]).toContain(out[i * 3 + k]);
      }
    }
  });

  it("has every dot back on the land at the end of the return", () => {
    const out = run("cloud", "globe", 1);
    expect(Array.from(out)).toEqual(Array.from(land));
  });

  it("swings out to the cloud mid-way and lands on the shape", () => {
    const motion = (t: number) => ({
      ...createDotMotion(),
      from: "path" as const,
      to: "shape" as const,
      t,
      bulge: 1,
    });
    const end = moveDots(layout, lines, motion(1), new Float32Array(6));
    for (let k = 0; k < 6; k++) {
      expect(Math.min(...[5, 6].map((p) => Math.abs(end[k] - p)))).toBeLessThan(
        1e-4,
      );
    }
    const mid = moveDots(layout, lines, motion(0.8), new Float32Array(6));
    const flat = moveDots(
      layout,
      lines,
      { ...motion(0.8), bulge: 0 },
      new Float32Array(6),
    );
    expect(Array.from(mid)).not.toEqual(Array.from(flat));
  });

  it("writes into out and returns it", () => {
    const out = new Float32Array(6);
    expect(moveDots(layout, lines, motionAt("globe", "cloud", 0.5), out)).toBe(
      out,
    );
  });
});
