import dihli1024 from "@/data/glyphs/dihli-1024.json";
import dihli2048 from "@/data/glyphs/dihli-2048.json";
import rihlaTest1024 from "@/data/glyphs/rihla-test-1024.json";
import rihlaTest2048 from "@/data/glyphs/rihla-test-2048.json";
import type { PointCount } from "./counts";

/** The words `pnpm lab:10` writes: one shaped by fontkit, one from an SVG. */
export const GLYPH_KEYS = ["dihli", "rihla-test"] as const;

export type GlyphKey = (typeof GLYPH_KEYS)[number];

type Glyph = { text: string; points: Float32Array };

const toGlyph = (json: { text: string; points: number[] }): Glyph => ({
  text: json.text,
  points: new Float32Array(json.points),
});

/**
 * Each word by point count, ready for the GPU. The JSON is already Y-up and
 * normalised: it is used exactly as it comes, with no flip.
 */
export const GLYPHS: Record<GlyphKey, Record<PointCount, Glyph>> = {
  dihli: { 1024: toGlyph(dihli1024), 2048: toGlyph(dihli2048) },
  "rihla-test": { 1024: toGlyph(rihlaTest1024), 2048: toGlyph(rihlaTest2048) },
};
