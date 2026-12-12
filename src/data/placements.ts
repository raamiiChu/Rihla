import { type Placement, placeInView } from "@/lib/camera/placement";
import { createCameraState, getCameraState } from "@/lib/camera/rail";
import { getGlobeFacing } from "@/lib/globe/facing";
import { placePoints } from "@/lib/line/place";
import { POINT_COUNT } from "@/lib/morph/constants";
import { resample } from "@/lib/morph/resample";
import { GLOBE_FACING, GLOBE_PLACEMENT, GLOBE_ROUTE_POINTS } from "./globe";
import { CAMERA_FOV, RAIL_LUT, STATION_RAIL_POSITIONS } from "./rail";
import { SHAPE_PLACEMENT, STATION_WEIGHTS, type StationId } from "./timeline";

/**
 * Each station's shape in the world, by id: placed in front of the camera
 * where it holds still for the dwell. Worked out once at load. Kept apart
 * from `timeline.ts` and `rail.ts`, since it needs both and the rail already
 * depends on the timeline.
 */
export const STATION_SHAPE_PLACEMENTS = Object.fromEntries(
  STATION_WEIGHTS.map(({ id }, i) => {
    const camera = getCameraState(
      STATION_RAIL_POSITIONS[i],
      RAIL_LUT,
      createCameraState(),
    );

    return [id, placeInView(camera, SHAPE_PLACEMENT, CAMERA_FOV)];
  }),
) as Record<StationId, Placement>;

/**
 * The globe in the world at each station that shows it: placed in front of
 * the camera as a shape is, then turned to face its place. Worked out once at
 * load. Keyed by the stations in `GLOBE_FACING`.
 */
export const STATION_GLOBE_PLACEMENTS = Object.fromEntries(
  Object.entries(GLOBE_FACING).map(([id, { lat, lon }]) => {
    const index = STATION_WEIGHTS.findIndex((station) => station.id === id);
    const camera = getCameraState(
      STATION_RAIL_POSITIONS[index],
      RAIL_LUT,
      createCameraState(),
    );
    const placement = placeInView(camera, GLOBE_PLACEMENT, CAMERA_FOV);

    // The camera's turn first in the product: the globe faces the camera.
    placement.quaternion.multiply(getGlobeFacing(lat, lon));

    return [id, placement];
  }),
) as Record<keyof typeof GLOBE_FACING, Placement>;

/**
 * The route as the visible line draws it on the globe: `POINT_COUNT` points
 * by arc length, placed in the world as each station's globe is. In world
 * coordinates, so the line needs no group of its own; a rise in the land is
 * a rise in these.
 */
export const STATION_GLOBE_ROUTES = Object.fromEntries(
  Object.entries(STATION_GLOBE_PLACEMENTS).map(([id, placement]) => {
    const { points } = resample(GLOBE_ROUTE_POINTS, POINT_COUNT, {
      closed: false,
    });

    return [id, placePoints(points, placement)];
  }),
) as Record<keyof typeof GLOBE_FACING, Float32Array>;
