import { MathUtils } from "three";
import type { LineTransition } from "@/lib/timeline/line";

/**
 * The slider's 0–1 as two steps of a station's dwell, the same transitions the
 * site feeds the dots and the line: the globe breaks up into the cloud
 * (first half), then the cloud gathers onto a shape (second half). Written
 * into `out` so a frame allocates nothing.
 */
export const getDemoTransition = (
  value: number,
  out: LineTransition,
): LineTransition => {
  const x = MathUtils.clamp(value, 0, 1) * 2;
  const scatter = x < 1;

  out.stationIndex = 0;
  out.from = scatter ? "globe" : "cloud";
  out.to = scatter ? "cloud" : "shape";
  out.t = scatter ? x : x - 1;

  return out;
};
