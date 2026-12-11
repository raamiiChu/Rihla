/**
 * Lab unit 14: dotted-globe points.
 * Run with `pnpm lab:14`. Writes unit-sphere points `[x0, y0, z0, …]`,
 * rounded to 4 decimals, into the unit's `_data/` (committed, like other
 * build output), so the page can import them.
 */

import { writeFileSync } from "node:fs";
import { feature } from "topojson-client";
import type { Topology } from "topojson-specification";
import land from "world-atlas/land-110m.json";
import { samplePoints } from "../lib/globe";

const POINT_COUNT = 20_000;

const OUT_DIR = "src/app/lab/(details)/14/_data";
export const OUT_FILES = {
  land: `${OUT_DIR}/globe-points.json`,
  reversed: `${OUT_DIR}/globe-points-reversed.json`,
};

const topology = land as unknown as Topology;
const landGeoJson = feature(topology, topology.objects.land);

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

writeFileSync(
  OUT_FILES.land,
  JSON.stringify(samplePoints(landGeoJson, POINT_COUNT)),
);
writeFileSync(
  OUT_FILES.reversed,
  JSON.stringify(samplePoints(reversedGeoJson, POINT_COUNT)),
);
