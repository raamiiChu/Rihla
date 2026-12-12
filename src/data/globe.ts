import type { RelativePlacement } from "@/lib/camera/placement";
import { latLonToVector3 } from "@/lib/globe/latLon";
import { joinArcs } from "@/lib/globe/route";
import globePoints from "./globe-points.json";
import { getPlaceCoordinates, getVisitPlace, ROUTE } from "./route";
import { type Coordinates, STOPS } from "./stops";
import type { StationId } from "./timeline";

/**
 * The dotted land on the unit sphere, `[x0, y0, z0, …]`, from
 * `scripts/build-globe.ts`. Static: it fades in and out with the globe state
 * and never morphs, so it is not resampled to `POINT_COUNT`.
 */
export const GLOBE_LAND_POINTS = new Float32Array(globePoints as number[]);

/** Segments in each leg of the route, and how far a leg rises per radian. */
const ARC_SEGMENTS = 64;
const LIFT_PER_RADIAN = 0.3;

/**
 * The whole route on the unit sphere, `[x0, y0, z0, …]`: a great-circle arc
 * for each leg, longer legs lifted higher. Visits keep their order and their
 * repeats (Baghdad is two visits). Not yet resampled to `POINT_COUNT`: that
 * comes with the morph into the rail path.
 */
const buildRoutePoints = (): Float32Array => {
  const [first, second, ...rest] = ROUTE.map((visit) => {
    const { lat, lon } = getPlaceCoordinates(getVisitPlace(visit));
    return latLonToVector3(lat, lon);
  });

  return joinArcs([first, second, ...rest], ARC_SEGMENTS, LIFT_PER_RADIAN);
};

export const GLOBE_ROUTE_POINTS = buildRoutePoints();

/**
 * How bright the land dots are against 1 for the route's line colour. Under
 * Bloom's threshold on purpose, so the dots stay a plain dim backdrop and
 * only the route glows. A first guess, to tune by eye.
 */
export const GLOBE_POINT_BRIGHTNESS = 0.8;

/** Land dot size in pixels; the globe is drawn in pixels, not world units. */
export const GLOBE_POINT_SIZE = 2;

/**
 * The occluder's colour against the station's background: darker, so the
 * far side reads as the globe's dark face. A first guess, to tune by eye.
 */
export const GLOBE_OCCLUDER_DARKNESS = 0.4;

/**
 * The stations whose dwell shows the globe, with the place that faces the
 * camera there. The prologue looks at Tangier; the finale at Mecca, near the
 * middle of the route, so one hemisphere holds the whole journey. First
 * guesses, to tune by eye.
 */
export const GLOBE_FACING = {
  tangier: STOPS.tangier.coordinates,
  fez: STOPS.mecca.coordinates,
} as const satisfies Partial<Record<StationId, Coordinates>>;

/**
 * Where the globe sits relative to a still camera, as shapes do. A radius of
 * 1 fills 0.8 of the view's height, so a framing of `0.4 × min(w, h)` per
 * unit (the design draft's prologue) is zoom 1, with no zoom to undo.
 */
export const GLOBE_PLACEMENT: RelativePlacement = {
  distance: 10,
  heightFraction: 0.8,
};
