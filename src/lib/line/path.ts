import { Vector3 } from "three";
import { type RailLUT, readRailAt } from "@/lib/camera/rail";

/** Which stretch of rail the path draws, and how far below it. */
export type PathAheadOptions = {
  /** How far ahead of the camera the path begins, as a fraction of the rail (`u`). */
  start: number;
  /** How much rail the path covers from there, as a fraction of the rail (`u`). */
  length: number;
  /**
   * How far below the rail to draw it, in world units, along the rail's own
   * up at each point (not the world's), so the camera rides above the line.
   */
  drop: number;
};

const _point = new Vector3();
const _up = new Vector3();

/**
 * Fills `out` with the stretch of rail ahead of the camera: point i sits at
 * `u + start + length × i / (n − 1)` on the rail, clamped to 0–1 (past the
 * end the points gather at the end), moved `drop` down the rail's up there.
 * Positions and ups are interpolated between the LUT's samples, the up
 * normalised again. Runs every frame, so it allocates nothing.
 *
 * @param lut The camera rail, as `buildRailLUT` returns.
 * @param u Where the camera is on the rail, 0–1.
 * @param out `[x0, y0, z0, ...]`; its length sets the number of points, n.
 * @returns `out`.
 * @throws {RangeError} When `out` does not hold at least two whole points.
 */
export const samplePathAhead = (
  lut: RailLUT,
  u: number,
  options: PathAheadOptions,
  out: Float32Array,
): Float32Array => {
  if (out.length % 3 !== 0) {
    throw new RangeError(
      `samplePathAhead: out.length must be a multiple of 3, got ${out.length}`,
    );
  }

  const pointCount = out.length / 3;
  if (pointCount < 2) {
    throw new RangeError(
      `samplePathAhead: out must hold at least two points, got ${pointCount}`,
    );
  }

  const { start, length, drop } = options;

  for (let i = 0; i < pointCount; i++) {
    // readRailAt clamps it to 0–1.
    const pointU = u + start + (length * i) / (pointCount - 1);

    readRailAt(lut, pointU, "position", _point);
    readRailAt(lut, pointU, "up", _up).normalize();

    _point.addScaledVector(_up, -drop).toArray(out, i * 3);
  }

  return out;
};
