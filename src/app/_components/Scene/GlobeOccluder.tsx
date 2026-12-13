import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Color, type Mesh, type MeshBasicMaterial } from "three";
import { GLOBE_OCCLUDER_DARKNESS } from "@/data/globe";
import { STOPS } from "@/data/stops";
import { STATION_WEIGHTS } from "@/data/timeline";
import { useLineTransition } from "@/hooks/useLineTransition";
import { createLineTransition, getStateWeight } from "@/lib/timeline/line";
import { useScrollStore } from "@/stores/scroll";

const OCCLUDER_RADIUS = 0.99;

/** Each station's background, and the darker colour the occluder fades to. */
const BACKGROUNDS = STATION_WEIGHTS.map(
  ({ id }) => new Color(STOPS[id].palette.background),
);
const SILHOUETTES = BACKGROUNDS.map((color) =>
  color.clone().multiplyScalar(GLOBE_OCCLUDER_DARKNESS),
);

const _transition = createLineTransition();

/**
 * The opaque ball inside the dotted globe, so the far side stays hidden.
 * Opaque and writing depth, so it cannot fade like the line: its colour
 * goes from the background to the darker silhouette as the globe comes in,
 * and it is hidden outright when the globe is not showing.
 */
const GlobeOccluder = () => {
  const meshRef = useRef<Mesh>(null);
  const materialRef = useRef<MeshBasicMaterial>(null);

  const readTransition = useLineTransition();

  useFrame(() => {
    const mesh = meshRef.current;
    const material = materialRef.current;
    if (!mesh || !material) {
      return;
    }

    const { progress } = useScrollStore.getState();
    readTransition(progress, _transition);
    const weight = getStateWeight(_transition, "globe");

    mesh.visible = weight > 0;
    material.color.lerpColors(
      BACKGROUNDS[_transition.stationIndex],
      SILHOUETTES[_transition.stationIndex],
      weight,
    );
  });

  return (
    <mesh ref={meshRef} renderOrder={-1} visible={false}>
      <sphereGeometry args={[OCCLUDER_RADIUS, 32, 32]} />
      <meshBasicMaterial ref={materialRef} toneMapped={false} />
    </mesh>
  );
};

export default GlobeOccluder;
