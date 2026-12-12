import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { getViewHeight } from "@/lib/camera/placement";
import { createCameraState, getCameraState } from "@/lib/camera/rail";
import { latLonToVector3 } from "@/lib/globe/latLon";
import { POINT_COUNT } from "@/lib/morph/constants";
import { GLOBE_FACING, GLOBE_PLACEMENT } from "./globe";
import {
  STATION_GLOBE_PLACEMENTS,
  STATION_GLOBE_ROUTES,
  STATION_SHAPE_PLACEMENTS,
} from "./placements";
import { CAMERA_FOV, RAIL_LUT, STATION_RAIL_POSITIONS } from "./rail";
import { SHAPE_PLACEMENT, STATION_WEIGHTS } from "./timeline";

const STATIONS = STATION_WEIGHTS.map(({ id }, i) => ({ id, i }));

const cameraAt = (i: number) =>
  getCameraState(STATION_RAIL_POSITIONS[i], RAIL_LUT, createCameraState());

describe("STATION_SHAPE_PLACEMENTS", () => {
  it("has a placement for every station and no others", () => {
    expect(Object.keys(STATION_SHAPE_PLACEMENTS).sort()).toEqual(
      STATION_WEIGHTS.map(({ id }) => id).sort(),
    );
  });

  it.each(STATIONS)("puts $id's shape in front of its camera", ({ id, i }) => {
    const camera = cameraAt(i);
    const forward = new Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const offset = STATION_SHAPE_PLACEMENTS[id].position
      .clone()
      .sub(camera.position);

    expect(offset.dot(forward)).toBeCloseTo(SHAPE_PLACEMENT.distance, 4);
  });

  it.each(STATIONS)("turns $id's shape to face its camera", ({ id, i }) => {
    expect(
      STATION_SHAPE_PLACEMENTS[id].quaternion.angleTo(cameraAt(i).quaternion),
    ).toBeCloseTo(0, 4);
  });

  it.each(STATIONS)("sizes $id's shape from the shared fraction", ({ id }) => {
    const viewHeight = getViewHeight(SHAPE_PLACEMENT.distance, CAMERA_FOV);

    expect(STATION_SHAPE_PLACEMENTS[id].scale).toBeCloseTo(
      (SHAPE_PLACEMENT.heightFraction * viewHeight) / 2,
      10,
    );
  });

  it.each(STATIONS)("gives $id finite numbers only", ({ id }) => {
    const { position, quaternion, scale } = STATION_SHAPE_PLACEMENTS[id];

    for (const value of [...position.toArray(), ...quaternion.toArray()]) {
      expect(Number.isFinite(value)).toBe(true);
    }
    expect(Number.isFinite(scale)).toBe(true);
  });
});

const GLOBE_IDS = Object.keys(GLOBE_FACING) as (keyof typeof GLOBE_FACING)[];

describe("STATION_GLOBE_PLACEMENTS", () => {
  it("has a placement for the stations that show the globe and no others", () => {
    expect(Object.keys(STATION_GLOBE_PLACEMENTS).sort()).toEqual(
      [...GLOBE_IDS].sort(),
    );
  });

  it.each(GLOBE_IDS)("puts %s's globe in front of its camera", (id) => {
    const i = STATION_WEIGHTS.findIndex((station) => station.id === id);
    const camera = cameraAt(i);
    const forward = new Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const offset = STATION_GLOBE_PLACEMENTS[id].position
      .clone()
      .sub(camera.position);

    expect(offset.dot(forward)).toBeCloseTo(GLOBE_PLACEMENT.distance, 4);
  });

  it.each(GLOBE_IDS)("turns %s's face to the camera, centred", (id) => {
    const i = STATION_WEIGHTS.findIndex((station) => station.id === id);
    const camera = cameraAt(i);
    const { lat, lon } = GLOBE_FACING[id];
    const { position, quaternion, scale } = STATION_GLOBE_PLACEMENTS[id];

    // The face's point, in the world: on the globe's near side, straight
    // between the camera and the globe's centre.
    const place = latLonToVector3(lat, lon)
      .multiplyScalar(scale)
      .applyQuaternion(quaternion)
      .add(position);
    const towardCamera = camera.position.clone().sub(position).normalize();

    expect(
      place.clone().sub(position).normalize().distanceTo(towardCamera),
    ).toBeCloseTo(0, 4);
  });
});

describe("STATION_GLOBE_ROUTES", () => {
  it.each(GLOBE_IDS)("gives %s's route POINT_COUNT finite points", (id) => {
    const route = STATION_GLOBE_ROUTES[id];

    expect(route).toHaveLength(POINT_COUNT * 3);
    expect(route.every(Number.isFinite)).toBe(true);
  });

  it.each(GLOBE_IDS)("starts %s's route on Tangier's face", (id) => {
    const { position, scale } = STATION_GLOBE_PLACEMENTS[id];
    const route = STATION_GLOBE_ROUTES[id];
    const start = new Vector3(route[0], route[1], route[2]);

    // Tangier is on the surface, so one radius from the centre.
    expect(start.distanceTo(position)).toBeCloseTo(scale, 3);
  });
});
