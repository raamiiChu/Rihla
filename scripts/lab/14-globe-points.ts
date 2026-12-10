/**
 * Lab unit 14: dotted-globe points.
 * Run with `pnpm lab:14`. Writes unit-sphere points `[x0, y0, z0, …]`,
 * rounded to 4 decimals, into the unit's `_data/` (committed, like other
 * build output), so the page can import them.
 */

import { writeFileSync } from "node:fs";
import { type GeoPermissibleObjects, geoContains } from "d3-geo";
import { MathUtils } from "three";
import { feature } from "topojson-client";
import type { Topology } from "topojson-specification";
import land from "world-atlas/land-110m.json";
import { latLonToVector3 } from "@/lib/globe/latLon";

const POINT_COUNT = 20_000;
const GOLDEN_ANGLE_DEG = MathUtils.radToDeg(Math.PI * (3 - Math.sqrt(5)));

const OUT_DIR = "src/app/lab/(details)/14/_data";
export const OUT_FILES = {
  land: `${OUT_DIR}/globe-points.json`,
  reversed: `${OUT_DIR}/globe-points-reversed.json`,
};

const topology = land as unknown as Topology;
const landGeoJson = feature(topology, topology.objects.land);

/** Fibonacci-sphere points that `geoJson` contains, flattened to `[x0, y0, z0, …]`. */
const samplePoints = (geoJson: GeoPermissibleObjects): number[] => {
  const positions: number[] = [];

  for (let i = 0; i < POINT_COUNT; i++) {
    const y = 1 - (2 * (i + 0.5)) / POINT_COUNT;
    const lat = MathUtils.radToDeg(Math.asin(y));
    const lon = i * GOLDEN_ANGLE_DEG;

    // Skip points outside the shape.
    if (!geoContains(geoJson, [lon, lat])) {
      continue;
    }

    const vector = latLonToVector3(lat, lon);
    positions.push(
      Math.round(vector.x * 10_000) / 10_000,
      Math.round(vector.y * 10_000) / 10_000,
      Math.round(vector.z * 10_000) / 10_000,
    );
  }

  return positions;
};

/**
 * The same land with every ring's point order reversed, as if it were RFC 7946
 * GeoJSON (exterior rings anticlockwise) handed to d3 unchanged.
 */
const reverseRings = (geoJson: typeof landGeoJson) => {
  const features = "features" in geoJson ? geoJson.features : [geoJson];
  const polygons = features.flatMap(({ geometry }) => {
    if (geometry?.type === "MultiPolygon") {
      return geometry.coordinates;
    }
    if (geometry?.type === "Polygon") {
      return [geometry.coordinates];
    }
    return [];
  });

  return {
    type: "MultiPolygon" as const,
    // toReversed returns a new array, so landGeoJson stays untouched.
    coordinates: polygons.map((polygon) =>
      polygon.map((ring) => ring.toReversed()),
    ),
  };
};

const reversedGeoJson = reverseRings(landGeoJson);

writeFileSync(OUT_FILES.land, JSON.stringify(samplePoints(landGeoJson)));
writeFileSync(
  OUT_FILES.reversed,
  JSON.stringify(samplePoints(reversedGeoJson)),
);
