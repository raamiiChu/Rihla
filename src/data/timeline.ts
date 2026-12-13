import type { ShapeFraming } from "@/lib/camera/framing";
import type { RelativePlacement } from "@/lib/camera/placement";
import {
  type CompiledDwell,
  compileDwellSequence,
  type DwellSequence,
  getSettleFraction,
} from "@/lib/timeline/dwell";
import {
  buildReducedRanges,
  compileReducedDwell,
} from "@/lib/timeline/reduced";
import {
  buildStationRanges,
  getLandingProgress,
  type StationWeights,
} from "@/lib/timeline/stations";

/**
 * The journey in order, and each station's share of the scroll. The only
 * place the order is written: everything else looks stations up by id.
 *
 * The weights are placeholders until the scenes exist. Each dwell is sized
 * to its sequence below: Tangier's is short, and Fez's runs longest, with
 * two changes and two holds.
 */
export const STATION_WEIGHTS = [
  { id: "tangier", flight: 0, dwell: 15 },
  { id: "mecca", flight: 10, dwell: 25 },
  { id: "samarkand", flight: 10, dwell: 25 },
  { id: "delhi", flight: 10, dwell: 25 },
  { id: "maldives", flight: 10, dwell: 25 },
  { id: "quanzhou", flight: 10, dwell: 25 },
  { id: "timbuktu", flight: 10, dwell: 25 },
  { id: "fez", flight: 10, dwell: 40 },
] as const satisfies readonly StationWeights[];

export const STATION_RANGES = buildStationRanges(STATION_WEIGHTS);

export type StationId = (typeof STATION_WEIGHTS)[number]["id"];

const DEFAULT_DWELL_SEQUENCE: DwellSequence = {
  from: "path",
  steps: [
    { to: "cloud", weight: 1 },
    { to: "shape", weight: 1.5 },
    { to: "shape", weight: 3 },
    { to: "cloud", weight: 1 },
    { to: "path", weight: 1 },
  ],
};

const DWELL_SEQUENCE_EXCEPTIONS: Partial<Record<StationId, DwellSequence>> = {
  tangier: {
    from: "globe",
    steps: [
      { to: "globe", weight: 3 },
      { to: "cloud", weight: 1 },
      { to: "path", weight: 1 },
    ],
  },
  fez: {
    from: "path",
    steps: [
      { to: "cloud", weight: 1 },
      { to: "globe", weight: 1 },
      { to: "globe", weight: 2 },
      { to: "cloud", weight: 1 },
      { to: "shape", weight: 1.5 },
      { to: "shape", weight: 3 },
    ],
  },
};

/**
 * The line's states through each station's dwell: the default sequence,
 * unless the station has one of its own.
 */
export const getDwellSequence = (id: StationId): DwellSequence => {
  return DWELL_SEQUENCE_EXCEPTIONS[id] ?? DEFAULT_DWELL_SEQUENCE;
};

/**
 * Each station's dwell sequence, compiled once at load, in timeline order
 * to line up with `STATION_RANGES`.
 */
export const STATION_DWELLS: readonly CompiledDwell[] = STATION_WEIGHTS.map(
  ({ id }) => compileDwellSequence(getDwellSequence(id)),
);

/**
 * The same stations for reduced motion, where nothing flies and nothing
 * morphs: each station's ranges run from one flight's midpoint to the next,
 * and its dwell shows only finished states (see `compileReducedDwell`).
 * Line up with `STATION_RANGES`, but the boundaries differ.
 */
export const STATION_REDUCED_RANGES = buildReducedRanges(STATION_RANGES);

export const STATION_REDUCED_DWELLS: readonly CompiledDwell[] =
  STATION_WEIGHTS.map(({ id }) => compileReducedDwell(getDwellSequence(id)));

/**
 * Where SKIP and the navigation land at each station: the start of its
 * dwell's first hold, so the shape (or globe) shows whole. In timeline order,
 * to line up with `STATION_RANGES`. The narration still starts at the arrival.
 */
export const STATION_LANDINGS: readonly number[] = STATION_RANGES.map(
  (range, i) => getLandingProgress(range, getSettleFraction(STATION_DWELLS[i])),
);

/**
 * Each station's shape relative to its still camera: on the axis, half the
 * view tall at zoom 1. World placements are in `placements.ts`; screen
 * position and size are `SHAPE_FRAMING`'s.
 */
export const SHAPE_PLACEMENT: RelativePlacement = {
  distance: 10,
  heightFraction: 0.5,
};

/** From the design draft; applied by `getFraming` through the projection. */
export const SHAPE_FRAMING: ShapeFraming = {
  landscape: {
    center: { x: 0.66, y: 0.44 },
    scale: { ofWidth: 0.17, ofHeight: 0.3 },
  },
  portrait: {
    center: { x: 0.5, y: 0.3 },
    scale: { ofWidth: 0.36 },
  },
};

/**
 * Stations whose shape sits somewhere else on screen than `SHAPE_FRAMING`.
 * The finale's calligraphy is centred over the globe's spot, with the summary
 * below it, from the design draft (a word about 0.71 of its font size per
 * unit, the font size `min(0.19w, 0.34h)`).
 */
export const SHAPE_FRAMING_OVERRIDES: Partial<Record<StationId, ShapeFraming>> =
  {
    // On a phone these three reach down into the year under them: higher and a
    // little smaller. Wide screens keep the default.
    delhi: {
      landscape: SHAPE_FRAMING.landscape,
      portrait: {
        center: { x: 0.5, y: 0.235 },
        scale: { ofWidth: 0.32 },
      },
    },
    quanzhou: {
      landscape: SHAPE_FRAMING.landscape,
      portrait: {
        center: { x: 0.5, y: 0.235 },
        scale: { ofWidth: 0.32 },
      },
    },
    timbuktu: {
      landscape: SHAPE_FRAMING.landscape,
      portrait: {
        center: { x: 0.5, y: 0.24 },
        scale: { ofWidth: 0.33 },
      },
    },
    fez: {
      landscape: {
        center: { x: 0.5, y: 0.42 },
        scale: { ofWidth: 0.135, ofHeight: 0.24 },
      },
      portrait: {
        center: { x: 0.5, y: 0.3 },
        scale: { ofWidth: 0.26 },
      },
    },
  };
