import { assertFinite } from "./assertFinite";
import { START_ANGLE } from "./constants";

/**
 * Euclid's algorithm: the greatest common divisor of a and b.
 */
const gcd = (a: number, b: number): number => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b !== 0) {
    const temp = b;
    b = a % b;
    a = temp;
  }
  return a;
};

/**
 * The star polygon {n/k}: n points evenly spaced round a circle of radius 1 on
 * the z = 0 plane, joined by stepping k points at a time. When n and k share
 * no factor, one stroke visits every point before returning to the first.
 *
 * The result is a polyline, `[x0, y0, z0, x1, y1, z1, ...]`, ready for
 * `resample(..., { closed: true })`:
 *
 * - n vertices; the last does not repeat the first, as `resample` adds the
 *   closing segment itself.
 * - Circle point 0 is at the top, (0, 1, 0), and the points count
 *   anticlockwise; vertex i sits on circle point (i × k) mod n.
 * - `{n/k}` and `{n/(n − k)}` draw the same shape in opposite directions.
 *
 * @throws {RangeError} When n < 3, k is outside 1 to n − 1, or n and k share
 * a factor (the star would not be one stroke).
 */
export const starPolygon = (n: number, k: number): Float32Array => {
  if (n < 3) {
    throw new RangeError("starPolygon: n must be at least 3");
  }

  if (k < 1 || k >= n) {
    throw new RangeError("starPolygon: k must be between 1 and n-1");
  }

  if (gcd(n, k) !== 1) {
    throw new RangeError("starPolygon: n and k must not share a factor");
  }

  const points = new Float32Array(n * 3);
  const stepAngle = (2 * Math.PI) / n;
  for (let i = 0; i < n; i++) {
    const circlePoint = (i * k) % n;
    const angle = circlePoint * stepAngle + START_ANGLE;

    points[i * 3] = Math.cos(angle);
    points[i * 3 + 1] = Math.sin(angle);
    points[i * 3 + 2] = 0;
  }

  return points;
};

/** One layer of a `layeredStar`. */
export type StarLayer = {
  /** Points round the circle, as in `starPolygon`. */
  n: number;
  /** Points stepped each time, as in `starPolygon`. */
  k: number;
  /** The circle's radius, above 0. */
  radius: number;
  /** Turned anticlockwise about the z axis, in radians. */
  rotation: number;
};

/**
 * Star polygons stacked as layers of a pattern, one run of points per layer,
 * in the order given. The runs are meant for `concatPoints`, which joins them
 * into one open line.
 *
 * Each layer is `starPolygon(n, k)` scaled by `radius` and turned by
 * `rotation`, with its first vertex repeated at the end (n + 1 vertices). An
 * open line gets no closing segment from `resample`, so without the repeat
 * each layer's last edge would be lost to the jump to the next layer.
 *
 * @throws {RangeError} When a layer's radius is not a finite number above 0,
 * its rotation is not finite, or its n and k fail `starPolygon`'s checks.
 */
export const layeredStar = (
  layers: readonly [StarLayer, ...StarLayer[]],
): Float32Array[] => {
  return layers.map(({ n, k, radius, rotation }, index) => {
    assertFinite(
      radius,
      `layeredStar: radius at index ${index} must be a finite number`,
    );

    if (radius <= 0) {
      throw new RangeError(
        `layeredStar: radius at index ${index} must be above 0`,
      );
    }

    assertFinite(
      rotation,
      `layeredStar: rotation at index ${index} must be a finite number`,
    );

    const star = starPolygon(n, k);
    const points = new Float32Array((n + 1) * 3);

    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);

    for (let i = 0; i < n + 1; i += 1) {
      const starPointIndex = i % n;

      const resizedX = star[starPointIndex * 3] * radius;
      const resizedY = star[starPointIndex * 3 + 1] * radius;
      const rotatedX = resizedX * cos - resizedY * sin;
      const rotatedY = resizedX * sin + resizedY * cos;

      points.set([rotatedX, rotatedY, 0], i * 3);
    }

    return points;
  });
};
