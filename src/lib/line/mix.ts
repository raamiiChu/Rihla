import { MathUtils } from "three";
import { LINE_HAND_OVER } from "@/lib/globe/dots";
import type { LineState } from "@/lib/timeline/dwell";
import type { LineTransition } from "@/lib/timeline/line";

/** The states that have points of their own to draw, for now. */
export type LitState = Extract<LineState, "path" | "shape" | "globe">;

/**
 * What the line draws this frame: whose points, and how bright. Written into
 * `out` rather than returned new, since it runs every frame.
 */
export type LineMix = {
  /** Whose points to draw; `null` when nothing is lit and the line is dark. */
  source: LitState | null;
  /** 0–1, to scale the line's colour by. */
  brightness: number;
};

export const createLineMix = (): LineMix => ({
  source: null,
  brightness: 0,
});

/** Whether `state` has points to draw: a type predicate, so a `true` narrows it. */
const isLit = (state: LineState, hasShape: boolean): state is LitState =>
  state === "path" || state === "globe" || (state === "shape" && hasShape);

/**
 * Turns a transition into a mix. The point cloud is the globe's land dots
 * (`dots.ts`), not points of the line's own, so the line is dark in the cloud:
 *
 * - `path`, `shape` and `globe` are lit, at brightness 1; `cloud` is dark,
 *   at 0. A `shape` is dark too when the station has none (`hasShape`
 *   false).
 * - Brightness goes linearly from `from`'s to `to`'s over `t`, except for a
 *   shape: it waits for the dots. It fades in over the last stretch of the
 *   step from the cloud (once the dots have gathered onto it), and out over
 *   the first stretch of the step to the cloud (as the dots come off it).
 * - The points come from whichever end is lit. When both are, and they
 *   differ, they switch halfway: `from` while `t` < 0.5, then `to`. The
 *   dwell sequences always pass through the cloud, so this is only a
 *   fallback. When neither is lit, `source` is `null`.
 *
 * Writes into `out` and returns it.
 */
export const getLineMix = (
  transition: LineTransition,
  hasShape: boolean,
  out: LineMix,
): LineMix => {
  const { from, to, t } = transition;
  const fromLit = isLit(from, hasShape);
  const toLit = isLit(to, hasShape);

  out.brightness = MathUtils.lerp(fromLit ? 1 : 0, toLit ? 1 : 0, t);

  if (hasShape && from === "cloud" && to === "shape") {
    out.brightness = MathUtils.smoothstep(t, LINE_HAND_OVER, 1);
  } else if (hasShape && from === "shape" && to === "cloud") {
    out.brightness = 1 - MathUtils.smoothstep(t, 0, 1 - LINE_HAND_OVER);
  }

  if (fromLit && toLit) {
    out.source = from === to || t < 0.5 ? from : to;
  } else if (fromLit) {
    out.source = from;
  } else if (toLit) {
    out.source = to;
  } else {
    out.source = null;
  }

  return out;
};
