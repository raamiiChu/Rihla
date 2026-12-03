import { type Placement, placeInView } from "@/lib/camera/placement";
import { createCameraState, getCameraState } from "@/lib/camera/rail";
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
