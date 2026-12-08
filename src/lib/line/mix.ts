import { MathUtils } from "three";
import type { LineState } from "@/lib/timeline/dwell";
import type { LineTransition } from "@/lib/timeline/line";

/** The states that have points of their own to draw, for now. */
export type LitState = Extract<LineState, "path" | "shape">;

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
  state === "path" || (state === "shape" && hasShape);

/**
 * Turns a transition into a mix, until the point cloud (unit 15) and the
 * globe (milestone #12) have points of their own:
 *
 * - `path` and `shape` are lit, at brightness 1; `cloud` and `globe` are
 *   dark, at 0. A `shape` is dark too when the station has none
 *   (`hasShape` false).
 * - Brightness goes linearly from `from`'s to `to`'s over `t`.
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
