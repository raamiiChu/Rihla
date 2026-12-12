import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { CustomBlending, MaxEquation, type PointsMaterial } from "three";
import {
  GLOBE_LAND_POINTS,
  GLOBE_POINT_BRIGHTNESS,
  GLOBE_POINT_SIZE,
} from "@/data/globe";
import { STATION_LINE_COLORS } from "@/data/line";
import { STATION_DWELLS, STATION_RANGES } from "@/data/timeline";
import {
  createLineTransition,
  getLineTransition,
  getStateWeight,
} from "@/lib/timeline/line";
import { useScrollStore } from "@/stores/scroll";

const _transition = createLineTransition();

/**
 * The dotted land: pixel-sized dots, Max blending and no depth write like the
 * glowing line, so the far side shows through unless the occluder hides it.
 * It fades by scaling the material's colour (black is unseen under Max), in
 * the line colour of the station whose dwell it is in.
 */
const GlobePoints = () => {
  const materialRef = useRef<PointsMaterial>(null);

  useFrame(() => {
    const material = materialRef.current;
    if (!material) {
      return;
    }

    const { progress } = useScrollStore.getState();
    getLineTransition(progress, STATION_RANGES, STATION_DWELLS, _transition);
    const weight = getStateWeight(_transition, "globe");

    material.color
      .copy(STATION_LINE_COLORS[_transition.stationIndex])
      .multiplyScalar(GLOBE_POINT_BRIGHTNESS * weight);
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          args={[GLOBE_LAND_POINTS, 3]}
          attach="attributes-position"
        />
      </bufferGeometry>
      <pointsMaterial
        ref={materialRef}
        // Black until the first frame sets the colour, so nothing flashes.
        color="black"
        size={GLOBE_POINT_SIZE}
        sizeAttenuation={false}
        blending={CustomBlending}
        blendEquation={MaxEquation}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
};

export default GlobePoints;
