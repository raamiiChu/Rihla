import { type GeoPermissibleObjects, geoContains } from "d3-geo";
import { MathUtils } from "three";
import { latLonToVector3 } from "@/lib/globe/latLon";

/** π (3 − √5) in degrees, the turn between neighbouring points. */
const GOLDEN_ANGLE_DEG = MathUtils.radToDeg(Math.PI * (3 - Math.sqrt(5)));

/**
 * The `index`-th of `count` points spread evenly over a sphere along a
 * Fibonacci (golden-angle) spiral, as `[lat, lon]` in degrees.
 *
 * - Latitude: the heights `y = 1 - 2 (index + 0.5) / count` are evenly spaced,
 *   so equal bands of latitude get equal area. The `+ 0.5` keeps the first and
 *   last points off the poles. Strictly between -90 and 90.
 * - Longitude: `index` golden angles, wrapped into [-180, 180).
 *
 * Runs at build time for every candidate, so it returns a small tuple rather
 * than filling an `out` parameter.
 *
 * @throws RangeError if `count` is not a positive integer, or `index` is not
 * an integer in [0, count).
 */
const fibonacciLatLon = (index: number, count: number): [number, number] => {
  if (!Number.isInteger(count) || count <= 0) {
    throw new RangeError(`count must be a positive integer, got ${count}`);
  }
  if (!Number.isInteger(index) || index < 0 || index >= count) {
    throw new RangeError(
      `index must be an integer in [0, ${count}), got ${index}`,
    );
  }

  const y = 1 - (2 * (index + 0.5)) / count;
  const lat = MathUtils.radToDeg(Math.asin(y));
  // Wrap with a double modulo: JS `%` keeps the sign of the dividend.
  const lon = ((((index * GOLDEN_ANGLE_DEG + 180) % 360) + 360) % 360) - 180;

  return [lat, lon];
};

const round4 = (value: number) => Math.round(value * 10_000) / 10_000;

/**
 * Fibonacci-sphere points, out of `candidateCount` tried, that `geoJson`
 * contains, flattened to unit-sphere `[x0, y0, z0, …]` (Y up) and rounded to
 * 4 decimals.
 */
const samplePoints = (
  geoJson: GeoPermissibleObjects,
  candidateCount: number,
): number[] => {
  const positions: number[] = [];

  for (let i = 0; i < candidateCount; i++) {
    const [lat, lon] = fibonacciLatLon(i, candidateCount);

    // d3-geo takes [lon, lat], the other way round from latLonToVector3.
    if (!geoContains(geoJson, [lon, lat])) {
      continue;
    }

    const { x, y, z } = latLonToVector3(lat, lon);
    positions.push(round4(x), round4(y), round4(z));
  }

  return positions;
};

export { fibonacciLatLon, samplePoints };
