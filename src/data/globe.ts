import type { Vector3 } from "three";
import type { ShapeFraming } from "@/lib/camera/framing";
import type { RelativePlacement } from "@/lib/camera/placement";
import { latLonToVector3 } from "@/lib/globe/latLon";
import { joinArcs } from "@/lib/globe/route";
import globePoints from "./globe-points.json";
import { getPlaceCoordinates, getVisitPlace, ROUTE } from "./route";
import { type Coordinates, type HexColor, STOPS } from "./stops";
import type { StationId } from "./timeline";

/**
 * The dotted land on the unit sphere, `[x0, y0, z0, …]`, from
 * `scripts/build-globe.ts`. Static: it fades in and out with the globe state
 * and never morphs, so it is not resampled to `POINT_COUNT`.
 */
export const GLOBE_LAND_POINTS = new Float32Array(globePoints as number[]);

/**
 * Segments in each leg of the route, and how far a leg rises per radian. The
 * design draft lifts a leg by about 0.02 + 0.05 × its angle, so the longest
 * leg stands about 0.05 off the globe; 0.08 per radian is the same without
 * the fixed 0.02.
 */
const ARC_SEGMENTS = 64;
const LIFT_PER_RADIAN = 0.08;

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
 * The land dots' colour: a neutral parchment from the design draft, not the
 * station's line colour, so the dots read as land and the route as the line.
 */
export const GLOBE_POINT_COLOR: HexColor = "#c9bf9f";

/**
 * How bright the land dots are against 1 for full colour. Under Bloom's
 * threshold on purpose, so the dots stay a plain dim backdrop and only the
 * route glows. A first guess, to tune by eye.
 */
export const GLOBE_POINT_BRIGHTNESS = {
  tangier: 0.5,
  // The draft dims the land in the finale so the route stands out.
  fez: 0.36,
} as const satisfies Record<keyof typeof GLOBE_FACING, number>;

/**
 * How bright the route is on the globe, against 1 for the full line. The
 * prologue shows none (the draft keeps the whole route for the finale and
 * leaves one dot, Tangier); the finale shows it whole until the route lights
 * up stretch by stretch.
 */
export const GLOBE_ROUTE_BRIGHTNESS = {
  tangier: 0,
  fez: 1,
} as const satisfies Record<keyof typeof GLOBE_FACING, number>;

/**
 * How bright the dots are once they are a cloud, against the land's own
 * brightness above: they brighten as they leave the land and gather onto the
 * line. A first guess, to tune by eye.
 */
export const GLOBE_CLOUD_BRIGHTNESS = 0.9;

/** Land dot size in pixels; the globe is drawn in pixels, not world units. */
export const GLOBE_POINT_SIZE = 2;

/**
 * The occluder's colour against the station's background: darker, so the
 * far side reads as the globe's dark face. A first guess, to tune by eye.
 */
export const GLOBE_OCCLUDER_DARKNESS = 0.4;

/**
 * The stations whose dwell shows the globe, with the point at the middle of
 * the disc seen from the camera there. From the design draft: the prologue
 * looks at (28°N, 12°E), so Tangier sits to the left of centre and the route
 * spreads to the right; the finale at (20°N, 42°E), the middle of the route,
 * so one hemisphere holds the whole journey.
 */
export const GLOBE_FACING = {
  tangier: { lat: 28, lon: 12 },
  fez: { lat: 20, lon: 42 },
} as const satisfies Partial<Record<StationId, Coordinates>>;

/**
 * Where the globe sits relative to a still camera, as shapes do. A radius of
 * 1 fills only 0.25 of the view's height, and the framing zooms in to the
 * size the draft wants. A small ball far away, magnified, is nearly flat
 * projection like the draft's; a big ball close up (0.8) bulged toward the
 * reader and pushed the features out to the rim.
 */
export const GLOBE_PLACEMENT: RelativePlacement = {
  distance: 10,
  heightFraction: 0.25,
};

/**
 * Where the globe sits on screen, from the design draft: the prologue's
 * globe is off the inline end of the text, the finale's is centred higher
 * so the whole route shows. `scale` is the globe's radius in pixels.
 * Applied by `getFraming` through the projection, as the shapes are.
 */
export const GLOBE_FRAMING = {
  tangier: {
    landscape: {
      center: { x: 0.64, y: 0.5 },
      scale: { ofWidth: 0.4, ofHeight: 0.4 },
    },
    portrait: {
      center: { x: 0.52, y: 0.3 },
      scale: { ofWidth: 0.42 },
    },
  },
  fez: {
    landscape: {
      center: { x: 0.5, y: 0.36 },
      scale: { ofWidth: 0.33, ofHeight: 0.33 },
    },
    portrait: {
      center: { x: 0.5, y: 0.3 },
      scale: { ofWidth: 0.42 },
    },
  },
} as const satisfies Record<keyof typeof GLOBE_FACING, ShapeFraming>;

/** The station marker's size in globe radii, and its HDR brightness for Bloom. */
export const GLOBE_MARKER_SIZE = 0.12;
export const GLOBE_MARKER_BRIGHTNESS = 3;

/** Just above the land dots, so the marker is not buried in them. */
export const GLOBE_MARKER_LIFT = 1.006;

/** Each marker's place in the globe's own space, by station id. */
export const GLOBE_MARKERS = {
  tangier: latLonToVector3(
    STOPS.tangier.coordinates.lat,
    STOPS.tangier.coordinates.lon,
    GLOBE_MARKER_LIFT,
  ),
  fez: latLonToVector3(
    STOPS.fez.coordinates.lat,
    STOPS.fez.coordinates.lon,
    GLOBE_MARKER_LIFT,
  ),
} as const satisfies Record<keyof typeof GLOBE_FACING, Vector3>;

/**
 * The halo round the globe, from the draft: a ring of the station's line
 * colour that peaks at the rim (0.985 radius) and is gone by `GLOBE_GLOW_RADIUS`.
 */
export const GLOBE_GLOW_RADIUS = 1.12;
export const GLOBE_GLOW_BRIGHTNESS = 0.2;

/**
 * The finale's flow, after the draft: a brighter stretch that runs from
 * Tangier to Fez on a loop, by time and not by scroll. `length` is a share of
 * the route's arc length; the head's glow is `headSize` globe radii across.
 * `gain` lifts the flow's colour above the line's, towards the accent.
 */
export const GLOBE_FLOW = {
  timing: { duration: 7, gap: 1.5, length: 0.08 },
  brightness: 0.7,
  gain: 1.5,
  headSize: 0.09,
} as const;

/**
 * The finale's lighting up, after the draft: the route lights from Tangier
 * along the first `span` of the hold on the globe, by scroll. What is not lit
 * yet shows at `unlit` of the line's colour (the draft's dim route is about
 * 0.3 of the lit one).
 */
export const GLOBE_LIGHTING = { span: 0.75, unlit: 0.3 } as const;

/**
 * Where the camera ends up as it goes down on the globe, from the draft's
 * dive: the globe fills the bottom of the screen (the prologue's, only, for
 * now; the finale's globe is not dived on).
 */
export const GLOBE_DIVE_FRAMING = {
  tangier: {
    landscape: {
      center: { x: 0.6, y: 0.98 },
      scale: { ofWidth: 0.55 },
    },
    portrait: {
      center: { x: 0.6, y: 0.62 },
      scale: { ofWidth: 1.05 },
    },
  },
} as const satisfies Partial<Record<keyof typeof GLOBE_FACING, ShapeFraming>>;

/**
 * Where the camera comes back from as the globe returns, the dive run
 * backwards: close above the globe, pulling back as the dots gather (the
 * finale's globe only).
 */
export const GLOBE_ARRIVAL_FRAMING = {
  fez: {
    landscape: {
      center: { x: 0.5, y: 0.95 },
      scale: { ofWidth: 0.5 },
    },
    portrait: {
      center: { x: 0.5, y: 0.7 },
      scale: { ofWidth: 1 },
    },
  },
} as const satisfies Partial<Record<keyof typeof GLOBE_FACING, ShapeFraming>>;

/**
 * How the land dots break up as the globe is left: each drifts
 * `min`–`max` globe radii from its place, one after another.
 */
export const GLOBE_SCATTER = {
  minDistance: 0.1,
  maxDistance: 0.65,
  seed: 5,
} as const;
