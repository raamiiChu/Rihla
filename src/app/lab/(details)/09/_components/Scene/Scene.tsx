import { Canvas } from "@react-three/fiber";
import { CANVAS_BG_COLOR } from "@/app/lab/const";
import FatLine from "./FatLine";

type SceneProps = {
  /** Calls `setPositions()` every frame instead of writing the buffers. */
  rebuildEveryFrame: boolean;
};

const Scene = ({ rebuildEveryFrame }: SceneProps) => {
  return (
    <Canvas orthographic camera={{ position: [0, 0, 10], zoom: 120 }}>
      <color attach="background" args={[CANVAS_BG_COLOR]} />

      <FatLine rebuildEveryFrame={rebuildEveryFrame} />
    </Canvas>
  );
};

export default Scene;
