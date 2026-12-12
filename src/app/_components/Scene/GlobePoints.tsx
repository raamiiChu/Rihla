import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  type BufferAttribute,
  Color,
  CustomBlending,
  MaxEquation,
  type PointsMaterial,
} from "three";
import {
  GLOBE_LAND_POINTS,
  GLOBE_POINT_BRIGHTNESS,
  GLOBE_POINT_COLOR,
  GLOBE_POINT_SIZE,
  GLOBE_SCATTER,
} from "@/data/globe";
import {
  STATION_DWELLS,
  STATION_RANGES,
  STATION_WEIGHTS,
} from "@/data/timeline";
import { applyScatter, createScatter } from "@/lib/globe/scatter";
import {
  createLineTransition,
  getLeavingFraction,
  getLineTransition,
  getStateWeight,
} from "@/lib/timeline/line";
import { useScrollStore } from "@/stores/scroll";

const _transition = createLineTransition();

/** The dots' colour in linear RGB (`Color` converts the sRGB hex). Read only. */
const POINT_COLOR = new Color(GLOBE_POINT_COLOR);

/**
 * The dotted land: pixel-sized dots, Max blending and no depth write like the
 * glowing line, so the far side shows through unless the occluder hides it.
 * It fades by scaling the material's colour; black is unseen under Max. When
 * the globe is left the dots drift apart, one after another, into a cloud.
 */
const GlobePoints = () => {
  const materialRef = useRef<PointsMaterial>(null);
  const attributeRef = useRef<BufferAttribute>(null);

  // Its own copy of the land, since the dots move as the globe breaks up.
  const { positions, scatter } = useMemo(
    () => ({
      positions: new Float32Array(GLOBE_LAND_POINTS),
      scatter: createScatter(
        GLOBE_LAND_POINTS.length / 3,
        GLOBE_SCATTER.minDistance,
        GLOBE_SCATTER.maxDistance,
        GLOBE_SCATTER.seed,
      ),
    }),
    [],
  );
  // The scatter last written, so a still globe is not rewritten every frame.
  const appliedScatter = useRef(0);

  useFrame(() => {
    const material = materialRef.current;
    if (!material) {
      return;
    }

    const { progress } = useScrollStore.getState();
    getLineTransition(progress, STATION_RANGES, STATION_DWELLS, _transition);
    const weight = getStateWeight(_transition, "globe");
    const id = STATION_WEIGHTS[_transition.stationIndex].id;
    const brightness =
      id in GLOBE_POINT_BRIGHTNESS
        ? GLOBE_POINT_BRIGHTNESS[id as keyof typeof GLOBE_POINT_BRIGHTNESS]
        : 0;

    material.color.copy(POINT_COLOR).multiplyScalar(brightness * weight);

    const amount = getLeavingFraction(_transition, "globe");
    const attribute = attributeRef.current;
    if (attribute && amount !== appliedScatter.current) {
      applyScatter(GLOBE_LAND_POINTS, scatter, amount, positions);
      attribute.needsUpdate = true;
      appliedScatter.current = amount;
    }
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          ref={attributeRef}
          args={[positions, 3]}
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
