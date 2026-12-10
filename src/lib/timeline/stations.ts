import { MathUtils } from "three";

/**
 * One station's share of the scroll. `flight` and `dwell` are relative
 * weights, not seconds or progress: the boundaries are derived from their sum.
 */
export type StationWeights = {
  id: string;
  /**
   * The flight into this station. On the first station, 0 starts the journey
   * at rest and anything above starts it mid-flight.
   */
  flight: number;
  /** The stay at this station, where the camera slows or stops. */
  dwell: number;
};

/**
 * One station's boundaries, in progress (0–1) rather than weights.
 * Its `dwellEnd` equals the next station's `flightStart`.
 */
export type StationRange = {
  id: string;
  /** Where the flight into this station begins. */
  flightStart: number;
  /** Where the flight ends and the dwell begins; equals `flightStart` when the flight weight is 0. */
  flightEnd: number;
  /** Where the dwell ends; 1 for the last station. */
  dwellEnd: number;
};

const assertValidWeight = (id: string, name: string, weight: number) => {
  if (!(weight >= 0 && Number.isFinite(weight))) {
    throw new Error(
      `${id}: ${name} weight must be non-negative and finite, got ${weight}`,
    );
  }
};

const assertValidWeights = (stationWeights: readonly StationWeights[]) => {
  stationWeights.forEach(({ id, flight, dwell }) => {
    assertValidWeight(id, "flight", flight);
    assertValidWeight(id, "dwell", dwell);
  });
};

/**
 * Converts each station's weights into progress boundaries by a running sum
 * divided by the total. Pure; call it once at load, not every frame.
 */
export const buildStationRanges = (
  stationWeights: readonly StationWeights[],
): readonly StationRange[] => {
  assertValidWeights(stationWeights);

  const totalWeight = stationWeights.reduce(
    (acc, { flight, dwell }) => acc + flight + dwell,
    0,
  );

  if (totalWeight <= 0) {
    throw new Error("Total weight must be positive");
  }

  let runningWeight = 0;
  return stationWeights.map(({ id, flight, dwell }) => {
    const flightStartWeight = runningWeight;
    const flightEndWeight = runningWeight + flight;
    const dwellEndWeight = flightEndWeight + dwell;

    runningWeight = dwellEndWeight;

    return {
      id,
      flightStart: flightStartWeight / totalWeight,
      flightEnd: flightEndWeight / totalWeight,
      dwellEnd: dwellEndWeight / totalWeight,
    };
  });
};

/**
 * The station whose range holds `progress`. Ranges are half-open,
 * [flightStart, dwellEnd), so a boundary belongs to the next station and a
 * station with no length is never returned. Progress outside 0–1 is clamped,
 * and 1 falls to the last station. Expects `ranges` from `buildStationRanges`:
 * ordered and contiguous, so checking `dwellEnd` alone is enough.
 */
export const getStationIndex = (
  progress: number,
  ranges: readonly StationRange[],
): number => {
  const clampedProgress = MathUtils.clamp(progress, 0, 1);

  const index = ranges.findIndex(({ dwellEnd }) => {
    return clampedProgress < dwellEnd;
  });

  return index === -1 ? ranges.length - 1 : index;
};

/**
 * The station whose dwell holds `progress`, or null mid-flight. Unlike
 * `getStationIndex`, which switches as soon as the flight into a station
 * begins, this only switches on arrival (`flightEnd`), so the narration shows
 * while the shape does and never during a flight. A station with no dwell is
 * never returned, not even at progress 1. Progress outside 0–1 is clamped.
 */
export const getDwellingStationIndex = (
  progress: number,
  ranges: readonly StationRange[],
): number | null => {
  const clampedProgress = MathUtils.clamp(progress, 0, 1);
  const stationIndex = getStationIndex(clampedProgress, ranges);
  const { flightEnd, dwellEnd } = ranges[stationIndex];

  const isDwelling = clampedProgress >= flightEnd && dwellEnd > flightEnd;

  return isDwelling ? stationIndex : null;
};

/**
 * Where navigation lands at a station: `fraction` of the way through its
 * dwell, as `getSettleFraction` gives it, in progress. 0 is the arrival
 * (`flightEnd`). A station with no dwell lands on its arrival.
 */
export const getLandingProgress = (
  range: StationRange,
  fraction: number,
): number => {
  const { flightEnd, dwellEnd } = range;

  return flightEnd + fraction * (dwellEnd - flightEnd);
};

/**
 * Where SKIP lands: the landing of the first station still ahead that has a
 * dwell to show. `landings` lines up with `ranges`, one progress per station,
 * each within its dwell; pass every `flightEnd` to land on arrivals. Mid-flight,
 * or in a dwell before its landing, that is the current station; past the
 * landing, the next one. A station with no dwell is passed over, since its
 * arrival already belongs to the next station. Returns null when no station is
 * left. Progress outside 0–1 is clamped. Throws a RangeError when `landings`
 * and `ranges` differ in length.
 */
export const getSkipDestination = (
  progress: number,
  ranges: readonly StationRange[],
  landings: readonly number[],
): number | null => {
  if (landings.length !== ranges.length) {
    throw new RangeError(
      `landings must have one entry per station (${ranges.length}), got ${landings.length}`,
    );
  }

  const clampedProgress = MathUtils.clamp(progress, 0, 1);

  const index = ranges.findIndex(
    ({ flightEnd, dwellEnd }, i) =>
      landings[i] > clampedProgress && dwellEnd > flightEnd,
  );

  return index === -1 ? null : landings[index];
};

/**
 * How many stations a jump between two progress values would fly straight
 * through: those whose whole dwell lies inside the jump, so its shape would
 * flash past. Partly crossed dwells do not count, since that is only leaving
 * the starting station or reaching the destination, and neither do stations
 * with no dwell. Symmetric, so jumping back counts the same as forward.
 * Progress outside 0–1 is clamped. Above 0, jump with `immediate` instead.
 */
export const countDestinationsBetween = (
  from: number,
  to: number,
  ranges: readonly StationRange[],
): number => {
  const clampedFrom = MathUtils.clamp(from, 0, 1);
  const clampedTo = MathUtils.clamp(to, 0, 1);

  const minimum = Math.min(clampedFrom, clampedTo);
  const maximum = Math.max(clampedFrom, clampedTo);

  return ranges.filter(({ flightEnd, dwellEnd }) => {
    return flightEnd > minimum && dwellEnd < maximum && dwellEnd > flightEnd;
  }).length;
};

/**
 * How far through this station's dwell `progress` is, 0–1, or null when it
 * is not in the dwell: mid-flight, outside the station, or a station with no
 * dwell. Remaps [flightEnd, dwellEnd) onto [0, 1); the dwell that ends at 1
 * includes its end, so progress 1 gives 1. Progress outside 0–1 is clamped.
 * Agrees with `getDwellingStationIndex`: non-null exactly when that returns
 * this station.
 */
export const getDwellProgress = (
  progress: number,
  range: StationRange,
): number | null => {
  const clampedProgress = MathUtils.clamp(progress, 0, 1);
  const { flightEnd, dwellEnd } = range;

  // No dwell at all: nothing to remap, and dividing would give NaN.
  if (dwellEnd <= flightEnd) {
    return null;
  }

  // Still flying in.
  if (clampedProgress < flightEnd) {
    return null;
  }

  // Past the dwell, which belongs to the next station; the last dwell ends
  // at 1 and keeps its end.
  const isLastStationEnd = dwellEnd === 1 && clampedProgress === 1;
  if (clampedProgress >= dwellEnd && !isLastStationEnd) {
    return null;
  }

  return (clampedProgress - flightEnd) / (dwellEnd - flightEnd);
};

/**
 * How far through the flight into this station `progress` is, 0–1, or null
 * when it is not in the flight: dwelling, outside the station, or a station
 * with no flight. Remaps [flightStart, flightEnd) onto [0, 1); a last station
 * with no dwell has its flight end at 1, and keeps that end, so progress 1
 * gives 1. Progress outside 0–1 is clamped. The mirror of `getDwellProgress`:
 * within a station's range, exactly one of the two is non-null.
 */
export const getFlightProgress = (
  progress: number,
  range: StationRange,
): number | null => {
  const clampedProgress = MathUtils.clamp(progress, 0, 1);
  const { flightStart, flightEnd } = range;

  // No flight at all: nothing to remap, and dividing would give NaN.
  if (flightEnd <= flightStart) {
    return null;
  }

  if (clampedProgress < flightStart) {
    return null;
  }

  const isLastStationEnd = flightEnd === 1 && clampedProgress === 1;
  if (clampedProgress >= flightEnd && !isLastStationEnd) {
    return null;
  }

  return (clampedProgress - flightStart) / (flightEnd - flightStart);
};

/**
 * How far along the station navigation's line to fill, from 0 to 1, with the
 * stations' dots evenly spaced along it. Between two landings the fill moves
 * linearly from one dot to the next, so it reaches a dot as that station's
 * shape shows whole. 0 up to the first landing, 1 from the last. With a
 * single station, 0 before its landing and 1 from it. Throws a RangeError
 * when `landings` is empty.
 */
export const getNavFill = (
  progress: number,
  landings: readonly number[],
): number => {
  if (landings.length === 0) {
    throw new RangeError("landings must not be empty");
  }

  const lastIndex = landings.length - 1;

  if (progress < landings[0]) {
    return 0;
  }
  if (progress >= landings[lastIndex]) {
    return 1;
  }

  // Past the first landing and before the last, so there is always a next
  // landing, and it lies beyond `progress`: the span is never 0.
  const index = landings.findLastIndex((landing) => landing <= progress);
  const span = landings[index + 1] - landings[index];
  const fraction = (progress - landings[index]) / span;

  return (index + fraction) / lastIndex;
};
