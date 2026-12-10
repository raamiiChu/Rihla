import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { CANVAS_BG_COLOR } from "@/app/lab/const";
import { ScrollDriverHandoff } from "@/components";
import { GLOBE_POINTS, type LandSource } from "../../_data/globe";
import GlobePoints from "./GlobePoints";
import Occluder from "./Occluder";
import RouteArcs from "./RouteArcs";

type SceneProps = {
  landSource: LandSource;
  showOccluder: boolean;
};

const Scene = ({ landSource, showOccluder }: SceneProps) => {
  return (
    <Canvas camera={{ position: [0, 0, 3], fov: 50 }}>
      <ScrollDriverHandoff />

      <color attach="background" args={[CANVAS_BG_COLOR]} />

      <GlobePoints points={GLOBE_POINTS[landSource]} />

      <RouteArcs />

      {showOccluder && <Occluder />}

      <OrbitControls enablePan={false} minDistance={1.5} maxDistance={6} />
    </Canvas>
  );
};

export default Scene;
