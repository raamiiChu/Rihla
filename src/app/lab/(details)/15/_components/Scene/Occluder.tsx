import { useFrame } from "@react-three/fiber";
import { type RefObject, useRef } from "react";
import { MathUtils, type Mesh } from "three";
import { CANVAS_BG_COLOR } from "@/app/lab/const";

type OccluderProps = {
  progressRef: RefObject<number>;
};

/**
 * Hides the far side of the globe while it is whole (as the site's occluder
 * does), then shrinks away as the dots scatter so it does not cut the cloud.
 */
const Occluder = ({ progressRef }: OccluderProps) => {
  const meshRef = useRef<Mesh>(null);

  useFrame(() => {
    const mesh = meshRef.current;
    if (mesh) {
      const gone = MathUtils.smoothstep(progressRef.current, 0, 0.12);
      mesh.scale.setScalar(Math.max(1e-3, 1 - gone));
    }
  });

  return (
    <mesh ref={meshRef} renderOrder={-1}>
      <sphereGeometry args={[0.99, 48, 32]} />
      <meshBasicMaterial color={CANVAS_BG_COLOR} />
    </mesh>
  );
};

export default Occluder;
