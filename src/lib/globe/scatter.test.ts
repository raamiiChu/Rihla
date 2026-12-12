import { describe, expect, it } from "vitest";
import { createScatter, getDrift } from "./scatter";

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

describe("getDrift", () => {
  it("has not started at 0 and has arrived at 1", () => {
    expect(getDrift(0, 0.5)).toBe(0);
    expect(getDrift(1, 1)).toBe(1);
  });

  it("starts later for a later delay", () => {
    expect(getDrift(0.25, 0)).toBeGreaterThan(getDrift(0.25, 0.5));
    expect(getDrift(0.25, 1)).toBe(0);
  });

  it("is halfway at the middle of its own move", () => {
    // delay 0: moves over 0–0.4, so the middle is 0.2.
    expect(getDrift(0.2, 0)).toBeCloseTo(0.5, 6);
  });
});
