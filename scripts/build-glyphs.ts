/**
 * Builds the calligraphy outlines the site morphs into, one JSON per word in
 * `src/data/glyphs/`. Run with `pnpm build:data`; the output is committed, so
 * Vercel never runs fontkit.
 *
 * Each source gives SVG paths, Y down: Arabic shaped with Amiri after
 * stripping the harakat, or (later) an SVG laid out by hand in Figma. Both go
 * through `buildGlyph`. The keys name the word, not a station: the shape
 * table maps station ids to these files.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { POINT_COUNT } from "@/lib/morph/constants";
import { stripHarakat } from "./lib/arabic";
import { buildGlyph } from "./lib/glyph";
import { layoutText, loadFont } from "./lib/shape";

const OUT_DIR = "src/data/glyphs";

const FONT_PATH = "assets/fonts/amiri/Amiri-Regular.ttf";

type GlyphSource = {
  /** The JSON's file name, before `.json`. */
  key: string;
  /** What it says. Harakat are stripped before shaping. */
  text: string;
  /**
   * The longest gap between sampled points, in the source's own units: Amiri
   * has 1,000 to the em, an SVG whatever its canvas has. Aim for several
   * hundred points across the word, ample for `POINT_COUNT`.
   */
  sampleSpacing: number;
  /** One `d` per glyph or path, Y down, in any order. */
  readPaths: (text: string) => string[];
};

const shapeWithAmiri = (text: string) =>
  layoutText(loadFont(FONT_PATH), text).glyphs.map(({ d }) => d);

const SOURCES: GlyphSource[] = [
  {
    // Delhi, spelt as in the source text.
    key: "dihli",
    text: "دهلي",
    // About 1,400 units wide: some 700 points across.
    sampleSpacing: 2,
    readPaths: shapeWithAmiri,
  },
  {
    // The finale's title word, "journey".
    key: "rihla",
    text: "رحلة",
    // About 1,100 units wide: some 550 points across.
    sampleSpacing: 2,
    readPaths: shapeWithAmiri,
  },
];

const main = () => {
  mkdirSync(OUT_DIR, { recursive: true });

  for (const { key, text, sampleSpacing, readPaths } of SOURCES) {
    const plainText = stripHarakat(text);
    const glyph = buildGlyph(readPaths(plainText), {
      text: plainText,
      sampleSpacing,
      pointCount: POINT_COUNT,
    });

    writeFileSync(`${OUT_DIR}/${key}.json`, JSON.stringify(glyph));
    console.log(`${key}: ${glyph.contours.length} contours`);
  }
};

main();
