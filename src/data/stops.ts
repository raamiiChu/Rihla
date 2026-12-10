import type { StationId } from "./timeline";

/** A CSS hex colour, e.g. `#d9a441`. */
type HexColor = `#${string}`;

/**
 * A station's colours by role. Plain sRGB hex, shared by the DOM and the
 * scene; pushing the line and accent above 1.0 for Bloom happens when they
 * are drawn, not here. Never near-black for `line` or `accent`: with max
 * blending, anything darker than the background is invisible.
 */
type Palette = {
  /** Always dark, though it may carry a tint. */
  background: HexColor;
  line: HexColor;
  accent: HexColor;
};

/** A point on the globe, in degrees. */
type Coordinates = { lat: number; lon: number };

/**
 * What a station is, whatever the language. Names, years and narration live
 * in `messages/*.json`, keyed by the same id; the order and where each shape
 * sits in the world live in `timeline.ts`.
 */
type Stop = {
  coordinates: Coordinates;
  /**
   * The place's name as the Rihla writes it, without harakat. Shown under the
   * station's title in every language, like the calligraphy.
   */
  arabicName: string;
  palette: Palette;
  /**
   * A line of the original Arabic, with its harakat, shown in the DOM beside
   * its translation. `null` until a line has been chosen and checked against
   * the source.
   */
  quote: string | null;
};

/** The globe scenes at either end: near-black space, warm gold, warm white. */
const GLOBE_PALETTE: Palette = {
  background: "#060814",
  line: "#e8b75a",
  accent: "#f6eedc",
};

/**
 * Every station in the timeline, by id. Typed as a `Record` over
 * `StationId`, so a station added to the timeline without an entry here
 * fails to compile. The colours follow the design draft (Night Voyage v2),
 * to be tuned once the scenes exist.
 */
const STOPS: Record<StationId, Stop> = {
  tangier: {
    coordinates: { lat: 35.76, lon: -5.83 },
    arabicName: "طنجة",
    palette: GLOBE_PALETTE,
    quote: null,
  },
  mecca: {
    coordinates: { lat: 21.42, lon: 39.83 },
    arabicName: "مكة",
    palette: { background: "#08070a", line: "#e3b04b", accent: "#fff1d6" },
    quote: null,
  },
  samarkand: {
    coordinates: { lat: 39.65, lon: 66.96 },
    arabicName: "سمرقند",
    palette: { background: "#071130", line: "#3fcfd3", accent: "#5b7cff" },
    quote: null,
  },
  delhi: {
    coordinates: { lat: 28.61, lon: 77.21 },
    arabicName: "دهلي",
    palette: { background: "#140a18", line: "#ff9a3c", accent: "#f6c56a" },
    quote: null,
  },
  maldives: {
    coordinates: { lat: 4.18, lon: 73.51 },
    arabicName: "ذيبة المهل",
    palette: { background: "#03171b", line: "#33e0c1", accent: "#e8fffb" },
    quote: null,
  },
  quanzhou: {
    coordinates: { lat: 24.87, lon: 118.68 },
    arabicName: "الزيتون",
    palette: { background: "#080c26", line: "#86dca0", accent: "#e6ecff" },
    quote: null,
  },
  timbuktu: {
    coordinates: { lat: 16.77, lon: -3.0 },
    arabicName: "تنبكتو",
    palette: { background: "#1a0f06", line: "#e9a83c", accent: "#f5e6c8" },
    quote: null,
  },
  fez: {
    coordinates: { lat: 34.02, lon: -5.01 },
    arabicName: "فاس",
    palette: GLOBE_PALETTE,
    quote: null,
  },
};

export type { Coordinates, HexColor, Palette, Stop };
export { STOPS };
