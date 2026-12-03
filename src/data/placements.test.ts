import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { getViewHeight } from "@/lib/camera/placement";
import { createCameraState, getCameraState } from "@/lib/camera/rail";
import { STATION_SHAPE_PLACEMENTS } from "./placements";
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
