import { useMemo } from "react";
import { BufferGeometry, Vector3 } from "three";
import { STATION_SHAPE_PLACEMENTS } from "@/data/placements";
import { STOPS } from "@/data/stops";
import { STATION_WEIGHTS } from "@/data/timeline";

const CIRCLE_SEGMENTS = 64;

/**
 * TEMPORARY: a unit circle where each station's shape will sit, with a
 * vertical diameter to show which way is up. A normalised shape fits inside
 * the circle. For tuning `SHAPE_PLACEMENT`; remove once the visible line
 * draws the real shapes.
 */
const PlacementGuides = () => {
  const geometry = useMemo(() => {
    const points = Array.from({ length: CIRCLE_SEGMENTS }, (_, i) => {
      const angle = (i / CIRCLE_SEGMENTS) * Math.PI * 2;
      return new Vector3(Math.cos(angle), Math.sin(angle), 0);
    });

    return new BufferGeometry().setFromPoints(points);
  }, []);

  const diameter = useMemo(
    () =>
      new BufferGeometry().setFromPoints([
        new Vector3(0, -1, 0),
        new Vector3(0, 1, 0),
      ]),
    [],
  );

  return STATION_WEIGHTS.map(({ id }) => {
    const { position, quaternion, scale } = STATION_SHAPE_PLACEMENTS[id];
    const colour = STOPS[id].palette.line;

    return (
      <group key={id} position={position} quaternion={quaternion} scale={scale}>
        <lineLoop geometry={geometry}>
          <lineBasicMaterial color={colour} />
        </lineLoop>
        <lineSegments geometry={diameter}>
          <lineBasicMaterial color={colour} />
        </lineSegments>
      </group>
    );
  });
};

export default PlacementGuides;
