import {
  countDestinationsBetween,
  getDwellingStationIndex,
  type StationRange,
} from "./stations";

/**
 * How the navigation menu reaches a station:
 * - `none`: already dwelling there, so stay put.
 * - `fly`: scroll smoothly, passing no whole dwell on the way.
 * - `masked`: fade out, jump with `immediate`, fade in.
 */
export type JumpMode = "none" | "fly" | "masked";

export type JumpOptions = {
  /** With reduced motion every jump is masked; staying put is still `none`. */
  prefersReducedMotion: boolean;
};

/**
 * How to jump from `progress` to the arrival (`flightEnd`) of station
 * `targetIndex`. Counted in half stations: dwelling at station d is at d,
 * flying to station k is at k − 0.5, and a distance above 1 is masked, as it
 * would flash a whole dwell past. Progress outside 0–1 is clamped. Throws a
 * RangeError when `targetIndex` is not an index of `ranges`.
 */
export const getJumpMode = (
  progress: number,
  targetIndex: number,
  ranges: readonly StationRange[],
  options: JumpOptions,
): JumpMode => {
  const isIndex =
    Number.isInteger(targetIndex) &&
    targetIndex >= 0 &&
    targetIndex < ranges.length;
  if (!isIndex) {
    throw new RangeError(
      `targetIndex must be an index of ranges (0–${ranges.length - 1}), got ${targetIndex}`,
    );
  }

  // Staying put comes first: with reduced motion it is still not a jump.
  if (getDwellingStationIndex(progress, ranges) === targetIndex) {
    return "none";
  }

  if (options.prefersReducedMotion) {
    return "masked";
  }

  // A whole dwell on the way is a distance above 1 in half stations.
  const destination = ranges[targetIndex].flightEnd;
  return countDestinationsBetween(progress, destination, ranges) > 0
    ? "masked"
    : "fly";
};
