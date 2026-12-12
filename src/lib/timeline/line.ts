import { MathUtils } from "three";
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

/**
 * How much of `state` is showing in `transition`, 0–1: 1 while it holds
 * `state`, 0 while it holds anything else, and a straight line between over
 * a step that enters or leaves it. Not between two other states, even if the
 * step passes through `state` in spirit: only the ends count.
 */
export const getStateWeight = (
  transition: LineTransition,
  state: LineState,
): number => {
  return MathUtils.lerp(
    transition.from === state ? 1 : 0,
    transition.to === state ? 1 : 0,
    transition.t,
  );
};

/**
 * How much of the globe's route is lit, 0–1, for the finale: it lights up
 * along the first `span` of the hold on the globe (smoothstepped, so it
 * starts and ends gently) and stays lit from then on. Scroll-driven: back up
 * and it dims again. 0 on the way in, 1 on the way out. `span` is a share of
 * the hold, above 0.
 *
 * @throws {RangeError} For a `span` that is not positive.
 */
export const getLitFraction = (
  transition: LineTransition,
  span: number,
): number => {
  if (!(span > 0)) {
    throw new RangeError(`getLitFraction: span must be positive, got ${span}`);
  }

  if (transition.from !== "globe") {
    return 0;
  }

  if (transition.to !== "globe") {
    return 1;
  }

  return MathUtils.smoothstep(transition.t / span, 0, 1);
};

/**
 * How far the globe's dots are scattered in `transition`, 0–1: 0 for the whole
 * globe, 1 for a cloud. They drift apart over the step that leaves the globe
 * and gather again over the step that enters it.
 */
export const getScatterAmount = (transition: LineTransition): number => {
  const { from, to, t } = transition;

  if (from === "globe" && to !== "globe") {
    return t;
  }

  if (to === "globe" && from !== "globe") {
    return 1 - t;
  }

  return 0;
};

/**
 * How the camera is framed on a globe, as shares of each framing: `shape`
 * of the shapes' framing, `dive` of the framing the camera goes down to when
 * it leaves the globe, `arrival` of the one it comes back from when it returns.
 * The globe's own framing is what is left of all of them.
 */
export type GlobeCamera = { shape: number; dive: number; arrival: number };

export const createGlobeCamera = (): GlobeCamera => ({
  shape: 1,
  dive: 0,
  arrival: 0,
});

/**
 * The camera's framing around a globe, step by step:
 * - the shapes' framing before it (a flight, a shape), easing to the arrival
 *   framing while the line becomes a cloud;
 * - arrival to the globe's own as the globe comes in;
 * - the globe's own while it holds;
 * - down to the dive framing as it is left, held there while it breaks up,
 *   and only once the cloud has formed easing back to the shapes'.
 * Writes into `out` and returns it.
 */
export const getGlobeCamera = (
  transition: LineTransition,
  out: GlobeCamera,
): GlobeCamera => {
  const { from, to, t } = transition;
  out.shape = 0;
  out.dive = 0;
  out.arrival = 0;

  if (to === "globe" && from !== "globe") {
    out.arrival = 1 - t;
  } else if (from === "globe" && to === "globe") {
    // Holding: the globe's own framing.
  } else if (from === "globe") {
    out.dive = t;
  } else if (from === "cloud") {
    out.dive = 1;
    out.shape = t;
  } else if (from === "path" && to === "cloud") {
    out.arrival = 1;
    out.shape = 1 - t;
  } else {
    out.shape = 1;
  }

  return out;
};
