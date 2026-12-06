import { POINT_COUNT } from "@/lib/morph/constants";
import type { GlyphData } from "@/lib/morph/glyph";
import {
  type PreparedShape,
  prepareShape,
  type ShapeSource,
} from "@/lib/morph/prepare";
import {
  archimedeanSpiral,
  cubicBezierPath,
  sineWaves,
} from "@/lib/shapes/curves";
import { layeredStar } from "@/lib/shapes/star";
import dihli from "./glyphs/dihli.json";
import type { StationId } from "./timeline";

/**
 * Each station's morph target, by id. The parameters start from the previews
 * on /lab/shapes; tune them there and copy the call back here.
 *
 * `null` means the station has no shape on purpose: Tangier is the globe, and
 * Fez waits for the *Rihla* calligraphy.
 */
export const STATION_SHAPE_SOURCES: Record<StationId, ShapeSource | null> = {
  tangier: null,
  mecca: {
    kind: "curve",
    curve: archimedeanSpiral({ turns: 3, innerRadius: 0.2 }),
    closed: false,
  },
  samarkand: {
    kind: "parts",
    parts: layeredStar([
      { n: 8, k: 3, radius: 1, rotation: 0 },
      { n: 8, k: 3, radius: 0.55, rotation: 0.39 },
    ]),
  },
  delhi: { kind: "glyph", glyph: dihli satisfies GlyphData },
  maldives: {
    kind: "curve",
    // Frequencies that are not whole multiples of each other: irregular waves.
    curve: sineWaves([
      { amplitude: 0.5, frequency: 2.3, phase: 0 },
      { amplitude: 0.25, frequency: 3.7, phase: 1.2 },
      { amplitude: 0.12, frequency: 6.1, phase: 2.5 },
    ]),
    closed: false,
  },
  quanzhou: {
    kind: "curve",
    // A sail: luff up the mast, leech down to the clew, foot back.
    curve: cubicBezierPath([
      [
        [-0.5, -0.7, 0],
        [-0.55, -0.1, 0],
        [-0.5, 0.4, 0],
        [-0.4, 0.9, 0],
      ],
      [
        [-0.4, 0.9, 0],
        [0.3, 0.75, 0],
        [0.75, 0.05, 0],
        [0.6, -0.7, 0],
      ],
      [
        [0.6, -0.7, 0],
        [0.3, -0.85, 0],
        [-0.2, -0.85, 0],
        [-0.5, -0.7, 0],
      ],
    ]),
    closed: true,
  },
  timbuktu: {
    kind: "curve",
    // The sawtooth series (1, ½, ⅓ at f, 2f, 3f) leans each crest like a dune.
    curve: sineWaves([
      { amplitude: 0.6, frequency: 2, phase: 0 },
      { amplitude: 0.3, frequency: 4, phase: 0 },
      { amplitude: 0.2, frequency: 6, phase: 0 },
    ]),
    closed: false,
  },
  fez: null,
};

/** Every station's shape, prepared once at load. */
export const STATION_SHAPES = Object.fromEntries(
  Object.entries(STATION_SHAPE_SOURCES).map(([id, source]) => [
    id,
    source && prepareShape(source, POINT_COUNT),
  ]),
) as Record<StationId, PreparedShape | null>;
