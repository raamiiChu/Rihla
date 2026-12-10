import { MathUtils, Vector3 } from "three";

/**
 * A point on a sphere centred at the origin, from latitude and longitude in
 * degrees. y is up; longitude 0 faces +z and 90°E faces +x, so the globe seen
 * from +z is not mirrored.
 *
 * Returns a new Vector3: it runs at build time and when arcs are built, not
 * every frame.
 */
const latLonToVector3 = (lat: number, lon: number, radius = 1): Vector3 => {
  const latRad = MathUtils.degToRad(lat);
  const lonRad = MathUtils.degToRad(lon);

  return new Vector3(
    radius * Math.cos(latRad) * Math.sin(lonRad),
    radius * Math.sin(latRad),
    radius * Math.cos(latRad) * Math.cos(lonRad),
  );
};

export { latLonToVector3 };
