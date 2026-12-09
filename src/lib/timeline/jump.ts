import { MathUtils } from "three";
import {
  countDestinationsBetween,
  getDwellingStationIndex,
  type StationRange,
} from "./stations";

/**
 * How the navigation menu reaches a station:
 * - `none`: already dwelling there, past its landing, so stay put.
 * - `fly`: scroll smoothly, passing no whole dwell on the way.
 * - `masked`: fade out, jump with `immediate`, fade in.
 */
export type JumpMode = "none" | "fly" | "masked";

export type JumpOptions = {
  /** With reduced motion every jump is masked; staying put is still `none`. */
  prefersReducedMotion: boolean;
};

/**
 * How to jump from `progress` to the landing of station `targetIndex`.
 * `landings` lines up with `ranges`, one progress per station, each within its
 * dwell. Counted in half stations: dwelling at station d is at d, flying to
 * station k is at k − 0.5, and a distance above 1 is masked, as it would flash
 * a whole dwell past. Dwelling at the target before its landing flies on to
 * it. Progress outside 0–1 is clamped. Throws a RangeError when `targetIndex`
 * is not an index of `ranges`, or `landings` differs from it in length.
 */
export const getJumpMode = (
  progress: number,
  targetIndex: number,
  ranges: readonly StationRange[],
  landings: readonly number[],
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
  if (landings.length !== ranges.length) {
    throw new RangeError(
      `landings must have one entry per station (${ranges.length}), got ${landings.length}`,
    );
  }

  const destination = landings[targetIndex];

  // Staying put comes first: with reduced motion it is still not a jump.
  const isSettledAtTarget =
    getDwellingStationIndex(progress, ranges) === targetIndex &&
    MathUtils.clamp(progress, 0, 1) >= destination;
  if (isSettledAtTarget) {
    return "none";
  }

  if (options.prefersReducedMotion) {
    return "masked";
  }

  // A whole dwell on the way is a distance above 1 in half stations.
  return countDestinationsBetween(progress, destination, ranges) > 0
    ? "masked"
    : "fly";
};
