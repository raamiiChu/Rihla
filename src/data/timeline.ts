import type { RelativePlacement } from "@/lib/camera/placement";
import {
  type CompiledDwell,
  compileDwellSequence,
  type DwellSequence,
  getSettleFraction,
} from "@/lib/timeline/dwell";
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
 * Where SKIP and the navigation land at each station: the start of its
 * dwell's first hold, so the shape (or globe) shows whole. In timeline order,
 * to line up with `STATION_RANGES`. The narration still starts at the arrival.
 */
export const STATION_LANDINGS: readonly number[] = STATION_RANGES.map(
  (range, i) => getLandingProgress(range, getSettleFraction(STATION_DWELLS[i])),
);

/**
 * Where each station's shape sits, relative to the camera holding still at
 * that station: half the screen tall, lifted a tenth to leave room for the
 * narration below. Shared by every station for now. The world placements
 * are worked out from the rail in `placements.ts`, since the rail depends on
 * this file.
 *
 * The design draft frames by aspect ratio instead: narration at the inline
 * start and the shape on the other side on wide screens, the shape in the top
 * half on tall ones. To revisit with the globe's framing.
 */
export const SHAPE_PLACEMENT: RelativePlacement = {
  distance: 10,
  heightFraction: 0.5,
  offsetFraction: 0.1,
};
