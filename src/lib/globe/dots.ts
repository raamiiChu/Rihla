import type { LineTransition } from "@/lib/timeline/line";
import { latLonToVector3 } from "./latLon";
import { getDrift, type Scatter } from "./scatter";

/** Where a dot can be: its place on the land, in the cloud, or on the line. */
export type DotAnchor = "land" | "cloud" | "path" | "shape";

/**
 * What the land dots are doing in a transition: going from one anchor to
 * another, `t` of the way. Written into `out`, since it runs every frame.
 */
export type DotMotion = {
  from: DotAnchor;
  to: DotAnchor;
  /** How far from `from` to `to`, 0–1. */
  t: number;
  /** 0–1: how much of the dots to show. 0 when they play no part. */
  visible: number;
  /** 0–1: how far the dots are from the land, to brighten them with. */
  cloudy: number;
  /**
   * 0–1: how much of its scatter offset a dot swings out by on the way from
   * `from` to `to`, out at the middle and back at the ends. For a step that
   * scatters and gathers in one go.
   */
  bulge: number;
};

export const createDotMotion = (): DotMotion => ({
  from: "land",
  to: "land",
  t: 0,
  visible: 0,
  cloudy: 0,
  bulge: 0,
});

/**
 * Where the dots' fade out begins as they reach the line, and where their fade
 * in ends as they leave it, as a share of the step: the line takes over from
 * the dots at that end.
 */
export const LINE_HAND_OVER = 0.8;

const smoothstep = (x: number, lo: number, hi: number) => {
  const u = Math.min(1, Math.max(0, (x - lo) / (hi - lo)));

  return u * u * (3 - 2 * u);
};

/**
 * The dots' motion at `transition`. They scatter into a cloud as the globe is
 * left, gather onto the line the cloud becomes (a path or a shape), and run
 * the same the other way when the globe comes back. Every other step has no
 * dots. Writes into `out` and returns it.
 */
export const getDotMotion = (
  transition: LineTransition,
  out: DotMotion,
): DotMotion => {
  const { from, to, t } = transition;
  out.from = "land";
  out.to = "land";
  out.t = t;
  out.visible = 0;
  out.cloudy = 0;
  out.bulge = 0;

  if (from === "globe" && to === "globe") {
    out.t = 0;
    out.visible = 1;
  } else if (from === "globe" && to === "cloud") {
    out.to = "cloud";
    out.visible = 1;
    out.cloudy = t;
  } else if (from === "cloud" && to === "globe") {
    out.from = "cloud";
    out.visible = 1;
    out.cloudy = 1 - t;
  } else if (from === "cloud" && (to === "path" || to === "shape")) {
    out.from = "cloud";
    out.to = to;
    out.visible = 1 - smoothstep(t, LINE_HAND_OVER, 1);
    out.cloudy = 1;
  } else if ((from === "path" || from === "shape") && to === "cloud") {
    out.from = from;
    out.to = "cloud";
    out.visible = smoothstep(t, 0, 1 - LINE_HAND_OVER);
    out.cloudy = 1;
  } else {
    out.t = 0;
  }

  return out;
};

/**
 * The dots' motion at a station with no globe, where they have no land to
 * come from. The line and the dots trade places at once, so nothing waits on
 * anything:
 *
 * - path to cloud: the dots show up on the path as it fades out;
 * - cloud to shape: they scatter and gather onto the shape in one swing, as
 *   the shape fades in;
 * - shape to cloud: the reverse, onto the path as the shape fades out;
 * - cloud to path: they fade out on the path as it comes back.
 *
 * Writes into `out` and returns it.
 */
export const getShapeDotMotion = (
  transition: LineTransition,
  out: DotMotion,
): DotMotion => {
  const { from, to, t } = transition;
  out.from = "path";
  out.to = "path";
  out.t = 0;
  out.visible = 0;
  out.cloudy = 1;
  out.bulge = 0;

  if (from === "path" && to === "cloud") {
    out.visible = t;
  } else if (from === "cloud" && to === "shape") {
    out.to = "shape";
    out.t = t;
    out.visible = 1 - smoothstep(t, LINE_HAND_OVER, 1);
    out.bulge = 1;
  } else if (from === "shape" && to === "cloud") {
    out.from = "shape";
    out.t = t;
    out.visible = smoothstep(t, 0, 1 - LINE_HAND_OVER);
    out.bulge = 1;
  } else if (from === "cloud" && to === "path") {
    out.visible = 1 - t;
  }

  return out;
};

/** Each dot's place in the ripple, and which point of the line it goes to. */
export type Ripple = {
  /** Per dot, 0–1: the delay, growing with its distance from the origin. */
  delays: Float32Array;
  /**
   * Per dot, 0–1 (excluding 1): how far along a line it lands, the nearest
   * dot at the start and the farthest at the end.
   */
  along: Float32Array;
};

/**
 * Orders `land` by distance from the place (`lat`, `lon`) so the dots move in
 * waves out from it: the delay grows with the distance (a little jitter, from
 * `scatter`'s random delays, breaks up the rings), and the nearest dot takes
 * the start of a line, the farthest the end.
 */
export const createRipple = (
  land: Float32Array,
  lat: number,
  lon: number,
  scatter: Scatter,
): Ripple => {
  const count = land.length / 3;
  const origin = latLonToVector3(lat, lon);
  const distances = new Float32Array(count);
  let farthest = 0;

  for (let i = 0; i < count; i++) {
    const dot =
      land[i * 3] * origin.x +
      land[i * 3 + 1] * origin.y +
      land[i * 3 + 2] * origin.z;
    const length =
      Math.hypot(land[i * 3], land[i * 3 + 1], land[i * 3 + 2]) || 1;
    distances[i] = Math.acos(Math.min(1, Math.max(-1, dot / length)));
    farthest = Math.max(farthest, distances[i]);
  }

  const order = Array.from({ length: count }, (_, i) => i).sort(
    (a, b) => distances[a] - distances[b],
  );
  const delays = new Float32Array(count);
  const along = new Float32Array(count);

  order.forEach((dot, rank) => {
    const key = farthest > 0 ? distances[dot] / farthest : 0;
    const jitter = (scatter.delays[dot] - 0.5) * 0.08;
    delays[dot] = Math.min(1, Math.max(0, key + jitter));
    along[dot] = rank / count;
  });

  return { delays, along };
};

/**
 * The points dots gather onto, `[x, y, z, …]` in the dots' own space: the
 * first `count` of `points` (a line that skips its jumps is shorter than the
 * array that holds it).
 */
export type DotLine = { points: Float32Array; count: number };

/** The lines the dots can gather onto; `null` for one that is not there. */
export type DotLines = { path: DotLine | null; shape: DotLine | null };

/** The set of things a dot is placed against. */
export type DotLayout = {
  /** `[x, y, z, …]` of the whole globe. */
  land: Float32Array;
  scatter: Scatter;
  ripple: Ripple;
};

const place = (
  { land, scatter, ripple }: DotLayout,
  lines: DotLines,
  anchor: DotAnchor,
  i: number,
  k: number,
): number => {
  if (anchor === "land") {
    return land[i * 3 + k];
  }

  if (anchor === "cloud") {
    return land[i * 3 + k] + scatter.offsets[i * 3 + k];
  }

  const line = lines[anchor];
  if (!line) {
    return land[i * 3 + k];
  }

  // Several dots share a point when there are more dots than line points.
  const point = Math.min(
    line.count - 1,
    Math.floor(ripple.along[i] * line.count),
  );

  return line.points[point * 3 + k];
};

/**
 * Writes the dots into `out` for `motion`. `lines` is where the lines are, for
 * a motion that starts or ends on one; `null` for one it does not touch. Every
 * frame while the dots move, so it allocates nothing. Each dot moves from its `from` place to its `to` place
 * on its own delay.
 */
export const moveDots = (
  layout: DotLayout,
  lines: DotLines,
  motion: DotMotion,
  out: Float32Array,
): Float32Array => {
  const { land, ripple } = layout;
  const count = land.length / 3;

  for (let i = 0; i < count; i++) {
    const drift = getDrift(motion.t, ripple.delays[i]);
    const swing = motion.bulge * 4 * drift * (1 - drift);
    for (let k = 0; k < 3; k++) {
      const a = place(layout, lines, motion.from, i, k);
      const b = place(layout, lines, motion.to, i, k);
      out[i * 3 + k] =
        a + (b - a) * drift + layout.scatter.offsets[i * 3 + k] * swing;
    }
  }

  return out;
};
