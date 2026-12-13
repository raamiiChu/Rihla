import { MathUtils } from "three";
import { getStationIndex, type StationRange } from "@/lib/timeline/stations";

/** What the reduced-motion camera asks of the scene at one progress. */
export type ReducedRail = {
  /** A rail position for `getCameraState`: always exactly a station's. */
  railProgress: number;
  /** 0–1 fade for the scene: 1 is fully shown, 0 is fully hidden. */
  opacity: number;
};

const FLIGHT_MIDPOINT = 0.5;

export const createReducedRail = (): ReducedRail => ({
  railProgress: 0,
  opacity: 1,
});

/**
 * The reduced-motion stand-in for `getRailProgress`: the camera never moves
 * between stations. Each flight splits at its midpoint. Before it the camera
 * stays at the previous station while `opacity` falls linearly from 1 to 0;
 * from it on the camera is at this station while `opacity` rises from 0 to 1.
 * So the jump from one station to the next happens at opacity 0. A dwell, and
 * a flight of length 0, hold the station at opacity 1. The first station flies
 * in from rail position 0, as `getRailProgress` does. Progress outside 0–1 is
 * clamped. Writes into `out` and returns it; called every frame, so it
 * allocates nothing.
 *
 * @throws RangeError when the two arrays do not list the same stations.
 */
export const getReducedRail = (
  progress: number,
  stationRanges: readonly StationRange[],
  stationRailPositions: readonly number[],
  out: ReducedRail,
): ReducedRail => {
  if (stationRanges.length !== stationRailPositions.length) {
    throw new RangeError(
      `getReducedRail: ${stationRanges.length} station ranges but ${stationRailPositions.length} rail positions`,
    );
  }

  const clampedProgress = MathUtils.clamp(progress, 0, 1);
  const stationIndex = getStationIndex(clampedProgress, stationRanges);

  const { flightStart, flightEnd } = stationRanges[stationIndex];

  let opacity = 1;
  let railProgress = stationRailPositions[stationIndex];

  // In `[flightStart, flightEnd)`. A flight of length 0 is an empty range, so
  // the division below never sees it.
  if (clampedProgress < flightEnd) {
    const fraction = MathUtils.inverseLerp(
      flightStart,
      flightEnd,
      clampedProgress,
    );
    opacity = Math.abs(1 - 2 * fraction);

    if (fraction < FLIGHT_MIDPOINT) {
      // The first station flies in from the start of the rail.
      railProgress =
        stationIndex > 0 ? stationRailPositions[stationIndex - 1] : 0;
    }
  }

  out.railProgress = railProgress;
  out.opacity = opacity;

  return out;
};
