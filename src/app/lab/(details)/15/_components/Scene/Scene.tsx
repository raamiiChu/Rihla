import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import type { RefObject } from "react";
import { CANVAS_BG_COLOR } from "@/app/lab/const";
import { ScrollDriverHandoff } from "@/components";
import { STAR_POINTS } from "../../_data/shape";
import DriftPoints from "./DriftPoints";
import StarLine from "./StarLine";

type SceneProps = {
  /** 0 (all line) to 1 (all points). Read in useFrame. */
  crossfadeRef: RefObject<number>;
  driftLinked: boolean;
};

const Scene = ({ crossfadeRef, driftLinked }: SceneProps) => {
  return (
    <Canvas camera={{ position: [0, 0, 3], fov: 50 }}>
      <ScrollDriverHandoff />

      <color attach="background" args={[CANVAS_BG_COLOR]} />

      {/* Both read the same points, so they overlap exactly while fading. */}
      <StarLine points={STAR_POINTS} crossfadeRef={crossfadeRef} />
      <DriftPoints
        points={STAR_POINTS}
        crossfadeRef={crossfadeRef}
        driftLinked={driftLinked}
      />

      <OrbitControls enablePan={false} minDistance={1.5} maxDistance={8} />
    </Canvas>
  );
};

export default Scene;
