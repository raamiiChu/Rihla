import land from "./globe-points.json";
import reversed from "./globe-points-reversed.json";

/** Which land data the points were filtered with. */
type LandSource = "land" | "reversed";

/**
 * Unit-sphere points `[x0, y0, z0, x1, …]`, written by `pnpm lab:14`.
 * Empty until the script has run.
 */
const GLOBE_POINTS: Record<LandSource, Float32Array> = {
  land: new Float32Array(land as number[]),
  reversed: new Float32Array(reversed as number[]),
};

const LAND_SOURCES: LandSource[] = ["land", "reversed"];

export type { LandSource };
export { GLOBE_POINTS, LAND_SOURCES };
