import type { CompiledDwell, DwellSequence, LineState } from "./dwell";
import { compileDwellSequence } from "./dwell";
import type { StationRange } from "./stations";

const getMidpoint = ({ flightStart, flightEnd }: StationRange) =>
  (flightStart + flightEnd) / 2;

/**
 * The stations' ranges for reduced motion, where nothing flies. Each station
 * starts at the midpoint of its flight, where `getReducedRail` moves the
 * camera onto it, and lasts until the next one's midpoint: so the previous
 * station's last state stays on screen while the scene fades out, and the new
 * one is there by the time it fades back in. The first station starts at its
 * own `flightStart`, and the last ends where the last one did. Every flight
 * has length 0. Call it once at load.
 */
export const buildReducedRanges = (
  ranges: readonly StationRange[],
): readonly StationRange[] => {
  return ranges.map((range, i) => {
    const start = i === 0 ? range.flightStart : getMidpoint(range);
    const next = ranges[i + 1];

    return {
      id: range.id,
      flightStart: start,
      flightEnd: start,
      dwellEnd: next ? getMidpoint(next) : range.dwellEnd,
    };
  });
};

/**
 * A dwell for reduced motion: only the holds of `sequence`, so the whole dwell
 * shows finished states and nothing morphs. Going from one hold to a different
 * one (the finale's globe to its calligraphy) is a cut: a step of weight 0.
 * A sequence with no hold becomes one hold on its last state. Call it once at
 * load.
 */
export const compileReducedDwell = (sequence: DwellSequence): CompiledDwell => {
  const holds = sequence.steps.filter((step, i) => {
    const before: LineState =
      i === 0 ? sequence.from : sequence.steps[i - 1].to;
    return step.to === before;
  });

  if (holds.length === 0) {
    const last = sequence.steps[sequence.steps.length - 1].to;
    return compileDwellSequence({
      from: last,
      steps: [{ to: last, weight: 1 }],
    });
  }

  const steps = [];
  let reached = holds[0].to;
  for (const hold of holds) {
    if (hold.to !== reached) {
      steps.push({ to: hold.to, weight: 0 });
      reached = hold.to;
    }
    steps.push(hold);
  }

  return compileDwellSequence({
    from: holds[0].to,
    steps: steps as unknown as DwellSequence["steps"],
  });
};
