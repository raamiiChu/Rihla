/**
 * What the visible line is drawing.
 * - `path`: the stretch of rail ahead of the camera, glowing into the distance.
 * - `cloud`: loose points between two other states.
 * - `shape`: the station's morph target (for the last station, the *Rihla*
 *   calligraphy).
 * - `globe`: the whole route on the dotted globe, drawn in pixel widths.
 */
export type LineState = "path" | "cloud" | "shape" | "globe";

/**
 * One move within a dwell: on to `to`, taking `weight` of the dwell. A step
 * whose `to` is the state already reached is a hold. Weights are relative
 * within the dwell; how long the dwell itself runs is the station's `dwell`
 * weight in the timeline.
 */
export type DwellStep = {
  to: LineState;
  weight: number;
};

/**
 * A dwell as a starting state and the steps from it. Each step carries its
 * own weight, so states and weights cannot fall out of step, and the tuple
 * type rules out an empty list at compile time.
 */
export type DwellSequence = {
  from: LineState;
  steps: readonly [DwellStep, ...DwellStep[]];
};

/** The state a dwell ends on: where its last step goes. */
export const getFinalState = (sequence: DwellSequence): LineState => {
  return sequence.steps[sequence.steps.length - 1].to;
};

/**
 * A dwell sequence laid out for lookup every frame: step i runs from
 * `states[i]` to `states[i + 1]` and takes `weights[i]`, so there is always
 * one more state than weights. Derived from a `DwellSequence` at load, never
 * written by hand.
 */
export type CompiledDwell = {
  states: readonly LineState[];
  weights: readonly number[];
};

/** Lays a sequence out as `CompiledDwell`. Call it once at load. */
export const compileDwellSequence = (
  sequence: DwellSequence,
): CompiledDwell => {
  return {
    states: [sequence.from, ...sequence.steps.map((step) => step.to)],
    weights: sequence.steps.map((step) => step.weight),
  };
};

/**
 * Where a dwell settles, as a fraction of the dwell (0–1): the start of its
 * first hold, the step that stays on the state it has reached. Navigation
 * lands here, so a jump shows the station's shape (or globe) whole rather
 * than the path still leading in. A dwell with no hold, or with every weight
 * 0, settles at its start.
 */
export const getSettleFraction = (dwell: CompiledDwell): number => {
  const { states, weights } = dwell;

  const holdIndex = weights.findIndex((_, i) => states[i] === states[i + 1]);
  if (holdIndex === -1) {
    return 0;
  }

  const totalWeight = weights.reduce((acc, weight) => acc + weight, 0);
  if (totalWeight === 0) {
    return 0;
  }

  const weightBefore = weights
    .slice(0, holdIndex)
    .reduce((acc, weight) => acc + weight, 0);

  return weightBefore / totalWeight;
};
