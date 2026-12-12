import { Matrix4, Quaternion, Vector3 } from "three";
import { latLonToVector3 } from "./latLon";

/**
 * The rotation that turns the globe so (`lat`, `lon`) faces +Z, with north
 * up and east to the right: seen from +Z, as a camera looking down −Z sees
 * it, the place is at the centre of the disc and the globe is not mirrored.
 * Put it first when composing with a camera's own rotation, to face the globe
 * towards that camera: `cameraQuaternion * facing`.
 *
 * @throws {RangeError} At a pole or for a latitude that is not a number: there
 * is no single direction of north to hold up.
 *
 * Built once at load, so it returns a new Quaternion.
 */
const getGlobeFacing = (lat: number, lon: number): Quaternion => {
  if (!(Math.abs(lat) < 90)) {
    throw new RangeError(
      `getGlobeFacing: latitude must be in (-90, 90), got ${lat}`,
    );
  }

  // The place's own direction is the view's +Z; north, with its part along
  // that direction taken off, is +Y; +X follows from the right-hand rule.
  const toward = latLonToVector3(lat, lon);
  const up = new Vector3(0, 1, 0)
    .addScaledVector(toward, -toward.y)
    .normalize();
  const right = new Vector3().crossVectors(up, toward);

  // The basis carries view directions to globe directions; we want the way
  // back.
  const basis = new Matrix4().makeBasis(right, up, toward);

  return new Quaternion().setFromRotationMatrix(basis).invert();
};

export { getGlobeFacing };
