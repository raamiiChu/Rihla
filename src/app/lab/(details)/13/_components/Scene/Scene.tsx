import { Canvas } from "@react-three/fiber";
import { CANVAS_BG_COLOR } from "@/app/lab/const";
import { LINE_COLOR, LINE_POINTS } from "../../_data/line";
import type { WidthMode } from "../../_data/widths";
import Effects from "./Effects";
import GlowLine from "./GlowLine";

type SceneProps = {
  widthMode: WidthMode;
  onWarmedUp: () => void;
};

const Scene = ({ widthMode, onWarmedUp }: SceneProps) => {
  return (
    <Canvas camera={{ position: [0, 0.6, 5], fov: 50 }}>
      <color attach="background" args={[CANVAS_BG_COLOR]} />

      <GlowLine
        points={LINE_POINTS}
        color={LINE_COLOR}
        widthMode={widthMode}
        onWarmedUp={onWarmedUp}
      />

      <Effects />
    </Canvas>
  );
};

export default Scene;
