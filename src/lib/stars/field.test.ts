import { describe, expect, it } from "vitest";
import { createStarField } from "./field";

describe("createStarField", () => {
  it("makes one position and one size per star, z left at 0", () => {
    const { positions, sizes } = createStarField(50, 0.5, 2, 1);
    expect(positions.length).toBe(150);
    expect(sizes.length).toBe(50);
    for (let i = 0; i < 50; i++) {
      expect(positions[i * 3 + 2]).toBe(0);
    }
  });

  it("keeps every star on the screen and within the sizes", () => {
    const { positions, sizes } = createStarField(200, 0.6, 3, 7);
    for (let i = 0; i < 200; i++) {
      expect(Math.abs(positions[i * 3])).toBeLessThanOrEqual(1);
      expect(Math.abs(positions[i * 3 + 1])).toBeLessThanOrEqual(1);
      expect(sizes[i]).toBeGreaterThanOrEqual(0.6);
      expect(sizes[i]).toBeLessThanOrEqual(3);
    }
  });

  it("gives each star a brightness and a tint between 0 and 1, mostly faint", () => {
    const { brightness, tints } = createStarField(400, 1, 2, 9);
    expect(brightness.length).toBe(400);
    expect(tints.length).toBe(400);
    for (let i = 0; i < 400; i++) {
      expect(brightness[i]).toBeGreaterThanOrEqual(0);
      expect(brightness[i]).toBeLessThanOrEqual(1);
      expect(tints[i]).toBeGreaterThanOrEqual(0);
      expect(tints[i]).toBeLessThanOrEqual(1);
    }
    const faint = Array.from(brightness).filter((b) => b < 0.25).length;
    expect(faint).toBeGreaterThan(200);
  });

  it("gives the same sky for the same seed and another for another", () => {
    const a = createStarField(20, 1, 2, 3);
    expect(Array.from(createStarField(20, 1, 2, 3).positions)).toEqual(
      Array.from(a.positions),
    );
    expect(Array.from(createStarField(20, 1, 2, 4).positions)).not.toEqual(
      Array.from(a.positions),
    );
  });

  it("allows no stars", () => {
    expect(createStarField(0, 1, 2, 1).sizes.length).toBe(0);
  });

  it("rejects a bad count or bad sizes", () => {
    expect(() => createStarField(-1, 1, 2, 1)).toThrow(RangeError);
    expect(() => createStarField(1.5, 1, 2, 1)).toThrow(RangeError);
    expect(() => createStarField(5, 0, 2, 1)).toThrow(RangeError);
    expect(() => createStarField(5, 3, 2, 1)).toThrow(RangeError);
  });
});
