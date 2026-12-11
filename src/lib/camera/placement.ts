import { MathUtils, type Quaternion, Vector3 } from "three";
import type { CameraState } from "./rail";

/**
 * Where something sits relative to a camera, in terms of what the camera
 * sees rather than world units, so moving it nearer or further keeps its size
 * on screen.
 */
export type RelativePlacement = {
  /** How far in front of the camera, in world units. */
  distance: number;
  /**
   * How much of the view's height a normalised shape (radius 1, so up to 2
   * units tall) fills: 0.5 is half the screen.
   */
  heightFraction: number;
};

/** A placement in the world, ready to set on an object. */
export type Placement = {
  position: Vector3;
  /** The camera's own: a flat shape facing +Z then faces the camera. */
  quaternion: Quaternion;
  /** A uniform scale for a normalised shape. */
  scale: number;
};

const FORWARD = new Vector3(0, 0, -1);

const assertPositive = (name: string, value: number) => {
  if (!(value > 0 && Number.isFinite(value))) {
    throw new RangeError(`${name} must be positive and finite, got ${value}`);
  }
};

/**
 * The height of the world a perspective camera sees at `distance`, given its
 * vertical field of view in degrees.
 */
export const getViewHeight = (distance: number, fovDegrees: number): number =>
  2 * distance * Math.tan(MathUtils.degToRad(fovDegrees) / 2);

/**
 * Places a normalised shape in front of a still camera. The camera looks
 * down its own −Z, so the shape takes the camera's rotation and sits on that
 * axis; `getFraming` moves it on screen. Allocates its
 * result: call it once at load, not every frame.
 */
export const placeInView = (
  camera: CameraState,
  { distance, heightFraction }: RelativePlacement,
  fovDegrees: number,
): Placement => {
  assertPositive("distance", distance);
  assertPositive("heightFraction", heightFraction);

  if (!(fovDegrees > 0 && fovDegrees < 180)) {
    throw new RangeError(
      `fovDegrees must be between 0 and 180, got ${fovDegrees}`,
    );
  }

  const viewHeight = getViewHeight(distance, fovDegrees);
  const forward = FORWARD.clone().applyQuaternion(camera.quaternion);

  return {
    position: camera.position.clone().addScaledVector(forward, distance),
    quaternion: camera.quaternion.clone(),
    scale: (heightFraction * viewHeight) / 2,
  };
};
