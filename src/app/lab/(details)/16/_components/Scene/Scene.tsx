import { Canvas } from "@react-three/fiber";
import { CANVAS_BG_COLOR } from "@/app/lab/const";
import { ScrollDriverHandoff } from "@/components";

/**
 * Nothing to draw yet: this canvas only mounts `ScrollDriverHandoff`, so the
 * readout can show the driver going from fallback to r3f.
 */
const Scene = () => {
  return (
    <Canvas>
      <ScrollDriverHandoff />
      <color attach="background" args={[CANVAS_BG_COLOR]} />
    </Canvas>
  );
};

export default Scene;
