import { Color } from "three";
import { getSegmentDimming } from "@/lib/line/dimming";
import type { PathAheadOptions } from "@/lib/line/path";
import { placePoints } from "@/lib/line/place";
import { STATION_SHAPE_PLACEMENTS } from "./placements";
import { RAIL_CURVE } from "./rail";
import { STATION_SHAPE_DOTS, STATION_SHAPES } from "./shapes";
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
export const JUMP_DIMMING = 0;

/**
 * How bright a station's lead-in is, against 1 for its shape: low enough to
 * keep it under Bloom's threshold, so it shows the plain line colour without
 * the shape's glow and whitened core. A first guess, to tune by eye.
 */
export const LEAD_IN_BRIGHTNESS = 0.35;

export type WidthMode = "pixel" | "world";

/** `linewidth` in CSS pixels for `pixel`, in world units for `world`. */
export const LINE_WIDTH: Record<WidthMode, number> = {
  pixel: 3,
  world: 0.025,
};

/** A station's shape, ready to write into the line's buffers every frame. */
export type WorldShape = {
  /** In world coordinates, already placed in front of the dwelling camera. */
  points: Float32Array;
  closed: boolean;
  /**
   * One factor per segment, as `writeSegments` writes them: jumps dimmed,
   * the lead-in dimmed and faded out before it meets the shape.
   */
  dimming: Float32Array;
  /** As `dimming`, with the lead-in left out: reduced motion draws none. */
  dimmingWithoutLeadIn: Float32Array;
};

/** Each station's shape placed in the world, worked out once at load. */
export const STATION_WORLD_SHAPES = Object.fromEntries(
  STATION_WEIGHTS.map(({ id }) => {
    const shape = STATION_SHAPES[id];
    if (!shape) {
      return [id, null];
    }

    const worldShape: WorldShape = {
      points: placePoints(shape.points, STATION_SHAPE_PLACEMENTS[id]),
      closed: shape.closed,
      // Placing scales evenly, so arc fractions are the same before and after.
      dimming: getSegmentDimming(shape.points, {
        closed: shape.closed,
        jumps: shape.jumps,
        jumpDimming: JUMP_DIMMING,
        fadeOut: shape.leadInFade,
        dimmed: { range: shape.leadIn, factor: LEAD_IN_BRIGHTNESS },
      }),
      // A factor of 0 is black, which Max blending leaves unseen.
      dimmingWithoutLeadIn: getSegmentDimming(shape.points, {
        closed: shape.closed,
        jumps: shape.jumps,
        jumpDimming: JUMP_DIMMING,
        dimmed: { range: shape.leadIn, factor: 0 },
      }),
    };

    return [id, worldShape];
  }),
) as Record<StationId, WorldShape | null>;

/**
 * How bright the dots beside a shape are at their core, against 1 for Bloom's
 * threshold. A first guess, to tune by eye.
 */
export const SHAPE_DOT_BRIGHTNESS = 1;

/** How far a dot's glow spreads past its radius, in radii. */
export const SHAPE_DOT_GLOW = 2;

/** A station's dots in the world: centres and radii, placed with its shape. */
export type WorldDots = {
  /** `[x, y, z, …]` in world coordinates. */
  points: Float32Array;
  /** Per dot, in world units. */
  radii: Float32Array;
};

/** Each station's dots beside its line placed in the world, once at load. */
export const STATION_WORLD_DOTS = Object.fromEntries(
  Object.entries(STATION_SHAPE_DOTS).map(([id, dots]) => {
    const placement = STATION_SHAPE_PLACEMENTS[id as StationId];
    const worldDots: WorldDots = {
      points: placePoints(dots.points, placement),
      radii: dots.radii.map((radius) => radius * placement.scale),
    };

    return [id, worldDots];
  }),
) as Partial<Record<StationId, WorldDots>>;

/**
 * Each station's line colour in linear RGB (`Color` converts the sRGB hex),
 * in timeline order to line up with `STATION_RANGES`. Shared: read, never
 * change.
 */
export const STATION_LINE_COLORS: readonly Color[] = STATION_WEIGHTS.map(
  ({ id }) => new Color(STOPS[id].palette.line),
);
