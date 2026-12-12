/**
 * Builds the dotted globe: unit-sphere points on land, `[x0, y0, z0, …]`,
 * written to `src/data/globe-points.json`. Run with `pnpm build:data`; the
 * output is committed, so the front end never does point-in-polygon.
 *
 * Land comes from `world-atlas` (TopoJSON), not plain Natural Earth GeoJSON:
 * d3-geo wants clockwise exterior rings, and the wrong winding fills the
 * whole sphere with dots. Lab unit 14 has the prototype and the proof.
 */
import { writeFileSync } from "node:fs";
import { feature } from "topojson-client";
import type { Topology } from "topojson-specification";
import land from "world-atlas/land-110m.json";
import { samplePoints } from "./lib/globe";

/** How many Fibonacci-sphere candidates to test; roughly 30% land on Earth. */
const CANDIDATE_COUNT = 30_000;

const OUT_FILE = "src/data/globe-points.json";

const topology = land as unknown as Topology;
const landGeoJson = feature(topology, topology.objects.land);

writeFileSync(
  OUT_FILE,
  JSON.stringify(samplePoints(landGeoJson, CANDIDATE_COUNT)),
);
