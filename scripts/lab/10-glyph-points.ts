/**
 * Unit 10: turn shaped Arabic into one line of points for the morph.
 * Run with `pnpm lab:10`. The production version is `scripts/build-glyphs.ts`;
 * this one stays to write both point counts for the unit's comparison.
 *
 * Unlike unit 01, the output is committed: the /lab/10 demo reads the JSON
 * and never runs fontkit. It lives with the unit, apart from the site's data.
 *
 * Steps, shared by every source after the first:
 * 1. Get SVG paths, Y down: shape the text with Amiri after stripping the
 *    harakat (`stripHarakat`, `layoutText`), or read an SVG exported from
 *    Figma with its transforms baked in (`readSvgPaths`).
 * 2. Split each path into contours at every `M` command.
 * 3. Sample each contour along its length with `svg-path-properties`, merge
 *    overlapping ones (`unionContours`, so joined letters leave no lines
 *    inside the word), then sort them right to left by where they actually
 *    sit (the centre of each contour's bounding box), not by glyph order.
 * 4. Join them into one open line and resample it to each point count.
 * 5. Normalise, flip Y back up (the one flip in the whole pipeline), round
 *    to 4 decimal places, and write one JSON per point count.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { concatPoints } from "@/lib/morph/concat";
import { normalize } from "@/lib/morph/normalize";
import { resample } from "@/lib/morph/resample";
import { sampleContour, splitContours, unionContours } from "../lib/contours";
import { layoutText, loadFont } from "../lib/shape";
import { readSvgPaths } from "../lib/svg";

/** The demo reads these; they are committed, not ignored like `scripts/lab/out`. */
const OUT_DIR = "src/app/lab/(details)/10/_data/json";

const FONT_PATH = "assets/fonts/amiri/Amiri-Regular.ttf";

/**
 * One word for the morph, and where its outlines come from. Both kinds give
 * SVG paths, Y down, and share everything after that.
 *
 * `sampleSpacing` is in the source's own units, so it differs: Amiri has
 * 1000 units to the em, while an exported SVG has whatever its canvas had.
 * Each should leave the word several hundred points across, enough detail
 * for any `POINT_COUNTS` after resampling.
 */
type GlyphSource = {
  /** The JSON's file name, before `-{count}.json`. */
  key: string;
  /** What it says, for the JSON; never shaped from here for an SVG. */
  text: string;
  sampleSpacing: number;
  /**
   * One `d` per glyph or path, in any order: contours are sorted later.
   * Takes `text` rather than reading `this`, which is lost when the source
   * is destructured.
   */
  readPaths: (text: string) => string[];
};

const SOURCES: GlyphSource[] = [
  {
    // Delhi, spelt as in the source text, shaped by fontkit.
    key: "dihli",
    text: "دهلي",
    // About 1,400 units wide: some 700 points across.
    sampleSpacing: 2,
    readPaths: (text) =>
      layoutText(loadFont(FONT_PATH), text).glyphs.map(({ d }) => d),
  },
  {
    // A test composition laid out by hand and exported as SVG.
    key: "rihla-test",
    text: "رحلة",
    // 64 units wide: some 640 points across.
    sampleSpacing: 0.1,
    readPaths: () =>
      readSvgPaths(readFileSync("assets/calligraphy/rihla-test.svg", "utf8")),
  },
];

/** Both counts are written, to compare the detail each keeps. */
const POINT_COUNTS = [1024, 2048] as const;

/** Keeps the JSON small and its diffs readable. */
const DECIMAL_PLACES = 4;

const toJsonPoints = (points: Float32Array): number[] => {
  return Array.from(points, (value, index) => {
    // SVG is Y-down and three.js Y-up: the one flip in the pipeline.
    return index % 3 === 1 ? -value : value;
  });
};

const roundTo = (value: number) => {
  return Math.round(value * 10 ** DECIMAL_PLACES) / 10 ** DECIMAL_PLACES;
};

/** Runs one source through the shared pipeline and writes its JSON. */
const writeGlyph = ({ key, text, sampleSpacing, readPaths }: GlyphSource) => {
  const sampledContours = unionContours(
    readPaths(text)
      .flatMap((d) => splitContours(d))
      .map((contour) => sampleContour(contour, sampleSpacing)),
  ).sort((a, b) => b.centerX - a.centerX);

  const {
    points: joinedPoints,
    starts,
    ends,
  } = concatPoints(sampledContours.map(({ points }) => points));

  POINT_COUNTS.forEach((count) => {
    const { points: resampledPoints, sourceT } = resample(joinedPoints, count, {
      closed: false,
    });
    const normalizedPoints = normalize(resampledPoints);
    const jsonPoints = toJsonPoints(normalizedPoints);

    // `ends` is exclusive, so a contour's last vertex is one before it.
    const contours = starts.map((start, index) => ({
      start: sourceT[start],
      end: sourceT[ends[index] - 1],
    }));

    writeFileSync(
      `${OUT_DIR}/${key}-${count}.json`,
      JSON.stringify(
        {
          text,
          pointCount: count,
          contours,
          points: jsonPoints,
        },
        (_key, value) => {
          return typeof value === "number" ? roundTo(value) : value;
        },
      ),
    );
  });
};

const main = () => {
  mkdirSync(OUT_DIR, { recursive: true });
  SOURCES.forEach(writeGlyph);
};

main();
