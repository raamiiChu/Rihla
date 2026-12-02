import type { CompiledDwell, LineState } from "./dwell";
import { createSegmentPosition, getSegmentPosition } from "./segments";
import {
  getDwellProgress,
  getStationIndex,
  type StationRange,
} from "./stations";

/**
 * What the visible line is doing at a given progress: going from one state
 * to another, `t` of the way, at a station. Written into `out` rather than
 * returned new, since it runs every frame.
 */
export type LineTransition = {
  /** The station whose range holds the progress, as `getStationIndex`. */
  stationIndex: number;
  from: LineState;
  to: LineState;
  /** How far from `from` to `to`, 0–1. */
  t: number;
};

export const createLineTransition = (): LineTransition => ({
  stationIndex: 0,
  from: "path",
  to: "path",
  t: 0,
});

const segmentPosition = createSegmentPosition();

/**
 * The line's transition at `progress`. In a flight it is the path, held;
 * in a dwell, the step of that station's sequence holding the dwell's
 * progress. `dwells` lines up with `ranges`, one per station. Progress
 * outside 0–1 is clamped. Writes into `out` and returns it.
 */
export const getLineTransition = (
  progress: number,
  ranges: readonly StationRange[],
  dwells: readonly CompiledDwell[],
  out: LineTransition,
): LineTransition => {
  const stationIndex = getStationIndex(progress, ranges);
  const dwell = dwells[stationIndex];
  const dwellProgress = getDwellProgress(progress, ranges[stationIndex]);

  out.stationIndex = stationIndex;

  // A flight always draws the path, whatever the dwell ahead starts on.
  if (dwellProgress === null) {
    out.from = "path";
    out.to = "path";
    out.t = 0;

    return out;
  }

  const { index, t } = getSegmentPosition(
    dwell.weights,
    dwellProgress,
    segmentPosition,
  );

  out.from = dwell.states[index];
  out.to = dwell.states[index + 1];
  out.t = t;

  return out;
};
