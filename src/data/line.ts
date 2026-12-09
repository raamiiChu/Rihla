import { Color } from "three";
import { getSegmentDimming } from "@/lib/line/dimming";
import type { PathAheadOptions } from "@/lib/line/path";
import { placePoints } from "@/lib/line/place";
import { STATION_SHAPE_PLACEMENTS } from "./placements";
import { RAIL_CURVE } from "./rail";
import { STATION_SHAPES } from "./shapes";
import { STOPS } from "./stops";
import { STATION_WEIGHTS, type StationId } from "./timeline";

/** The rail's length in world units, to turn distances into `u`. */
const RAIL_LENGTH = RAIL_CURVE.getLength();

/**
 * The stretch of rail the path draws in a flight, in world units here and
 * converted to `u` below. First guesses, to tune by eye.
 */
const PATH_START = 1;
const PATH_LENGTH = 80;
const PATH_DROP = 1.5;

export const PATH_AHEAD: PathAheadOptions = {
  start: PATH_START / RAIL_LENGTH,
  length: PATH_LENGTH / RAIL_LENGTH,
  drop: PATH_DROP,
};

/** The line's colour is multiplied by this: above Bloom's threshold of 1. */
export const LINE_BRIGHTNESS = 3;

/** How bright a jump between parts is, against 1 for the strokes. */
export const JUMP_DIMMING = 0.2;

export type WidthMode = "pixel" | "world";

/** `linewidth` in CSS pixels for `pixel`, in world units for `world`. */
export const LINE_WIDTH: Record<WidthMode, number> = {
  pixel: 3,
  world: 0.05,
};

/** A station's shape, ready to write into the line's buffers every frame. */
export type WorldShape = {
  /** In world coordinates, already placed in front of the dwelling camera. */
  points: Float32Array;
  closed: boolean;
  /** One factor per segment, as `writeSegments` writes them. */
  dimming: Float32Array;
};

/** Each station's shape placed in the world, worked out once at load. */
export const STATION_WORLD_SHAPES = Object.fromEntries(
  STATION_WEIGHTS.map(({ id }) => {
    const shape = STATION_SHAPES[id];
    if (!shape) {
      return [id, null];
    }

    const pointCount = shape.points.length / 3;
    const worldShape: WorldShape = {
      points: placePoints(shape.points, STATION_SHAPE_PLACEMENTS[id]),
      closed: shape.closed,
      dimming: getSegmentDimming(
        shape.jumps,
        pointCount,
        shape.closed,
        JUMP_DIMMING,
      ),
    };

    return [id, worldShape];
  }),
) as Record<StationId, WorldShape | null>;

/**
 * Each station's line colour in linear RGB (`Color` converts the sRGB hex),
 * in timeline order to line up with `STATION_RANGES`. Shared: read, never
 * change.
 */
export const STATION_LINE_COLORS: readonly Color[] = STATION_WEIGHTS.map(
  ({ id }) => new Color(STOPS[id].palette.line),
);
