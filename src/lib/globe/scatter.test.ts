import { describe, expect, it } from "vitest";
import { applyScatter, createScatter } from "./scatter";

describe("createScatter", () => {
  it("gives each dot an offset and a delay", () => {
    const { offsets, delays } = createScatter(10, 0.25, 0.5, 1);
    expect(offsets).toHaveLength(30);
    expect(delays).toHaveLength(10);
  });

  it("keeps the distances and the delays in range", () => {
    const { offsets, delays } = createScatter(200, 0.25, 0.5, 1);
    for (let i = 0; i < 200; i++) {
      const distance = Math.hypot(
        offsets[i * 3],
        offsets[i * 3 + 1],
        offsets[i * 3 + 2],
      );
      expect(distance).toBeGreaterThanOrEqual(0.25 - 1e-6);
      expect(distance).toBeLessThanOrEqual(0.5 + 1e-6);
      expect(delays[i]).toBeGreaterThanOrEqual(0);
      expect(delays[i]).toBeLessThan(1);
    }
  });

  it("is the same for the same seed and different for another", () => {
    expect(createScatter(5, 0, 1, 7)).toEqual(createScatter(5, 0, 1, 7));
    expect(createScatter(5, 0, 1, 7).offsets).not.toEqual(
      createScatter(5, 0, 1, 8).offsets,
    );
  });

  it("throws on a bad count or distances", () => {
    expect(() => createScatter(-1, 0, 1, 1)).toThrow(RangeError);
    expect(() => createScatter(1.5, 0, 1, 1)).toThrow(RangeError);
    expect(() => createScatter(1, 1, 0.5, 1)).toThrow(RangeError);
  });
});

describe("applyScatter", () => {
  const base = new Float32Array([1, 0, 0, 0, 1, 0]);

  it("leaves the globe whole at 0", () => {
    const scatter = createScatter(2, 0.5, 1, 3);
    const out = new Float32Array(6);
    expect(Array.from(applyScatter(base, scatter, 0, out))).toEqual(
      Array.from(base),
    );
  });

  it("puts every dot at its full offset at 1", () => {
    const scatter = createScatter(2, 0.5, 1, 3);
    const out = applyScatter(base, scatter, 1, new Float32Array(6));
    for (let k = 0; k < 6; k++) {
      expect(out[k]).toBeCloseTo(base[k] + scatter.offsets[k], 6);
    }
  });

  it("moves the dots one after another, not all at once", () => {
    const scatter = createScatter(200, 0.5, 1, 3);
    const big = new Float32Array(600);
    const out = applyScatter(big, scatter, 0.25, new Float32Array(600));
    let moved = 0;
    for (let i = 0; i < 200; i++) {
      if (out[i * 3] !== 0 || out[i * 3 + 1] !== 0 || out[i * 3 + 2] !== 0) {
        moved++;
      }
    }
    expect(moved).toBeGreaterThan(0);
    expect(moved).toBeLessThan(200);
  });

  it("writes into out and returns it", () => {
    const scatter = createScatter(2, 0.5, 1, 3);
    const out = new Float32Array(6);
    expect(applyScatter(base, scatter, 0.5, out)).toBe(out);
  });
});
