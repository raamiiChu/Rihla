import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import type { RefObject } from "react";
import { CANVAS_BG_COLOR } from "@/app/lab/const";
import { ScrollDriverHandoff } from "@/components";
import { STAR_POINTS } from "../../_data/shape";
import CloudPoints from "./CloudPoints";
import Occluder from "./Occluder";
import StarLine from "./StarLine";

type SceneProps = {
  /** 0–1 across both steps. Read in useFrame. */
  progressRef: RefObject<number>;
  ripple: boolean;
};

const Scene = ({ progressRef, ripple }: SceneProps) => {
  return (
    <Canvas camera={{ position: [0, 0, 3], fov: 50 }}>
      <ScrollDriverHandoff />

      <color attach="background" args={[CANVAS_BG_COLOR]} />

      <Occluder progressRef={progressRef} />
      <CloudPoints progressRef={progressRef} ripple={ripple} />
      <StarLine points={STAR_POINTS} progressRef={progressRef} />

      <OrbitControls enablePan={false} minDistance={1.5} maxDistance={8} />
    </Canvas>
  );
};

export default Scene;
