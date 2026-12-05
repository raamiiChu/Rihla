import { describe, expect, it } from "vitest";
import { POINT_COUNT } from "@/lib/morph/constants";
import type { GlyphData } from "@/lib/morph/glyph";
import dihliJson from "./glyphs/dihli.json";

// Fails to type check if the JSON drifts from the shape the site expects.
const dihli: GlyphData = dihliJson;

describe.each([{ key: "dihli", glyph: dihli, text: "دهلي" }])(
  "src/data/glyphs/$key.json",
  ({ glyph, text }) => {
    it("says what it should, without harakat", () => {
      expect(glyph.text).toBe(text);
    });

    it("holds `POINT_COUNT` points", () => {
      expect(glyph.pointCount).toBe(POINT_COUNT);
      expect(glyph.points).toHaveLength(POINT_COUNT * 3);
    });

    it("holds finite numbers only, with every Z at 0", () => {
      expect(glyph.points.every(Number.isFinite)).toBe(true);
      for (let i = 2; i < glyph.points.length; i += 3) {
        expect(glyph.points[i]).toBe(0);
      }
    });

    it("fits the unit sphere, touching it", () => {
      let furthest = 0;
      for (let i = 0; i < glyph.points.length; i += 3) {
        furthest = Math.max(
          furthest,
          Math.hypot(glyph.points[i], glyph.points[i + 1]),
        );
      }

      expect(furthest).toBeCloseTo(1, 3);
    });

    it("has contours running from 0 to 1, in order", () => {
      const { contours } = glyph;

      expect(contours.length).toBeGreaterThan(0);
      expect(contours[0].start).toBe(0);
      expect(contours[contours.length - 1].end).toBe(1);
      contours.forEach(({ start, end }, i) => {
        expect(start).toBeLessThanOrEqual(end);
        if (i > 0) {
          expect(contours[i - 1].end).toBeLessThanOrEqual(start);
        }
      });
    });
  },
);
