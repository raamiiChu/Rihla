import { Canvas } from "@react-three/fiber";
import type { RefObject } from "react";
import { CANVAS_BG_COLOR } from "@/app/lab/const";
import { GLYPH_COLOR, STAR_COLOR } from "../../_data/colors";
import type { ToneMappingChoice } from "../../_data/controls";
import { GLYPH_JUMPS, GLYPH_POINTS, STAR_POINTS } from "../../_data/shapes";
import Effects from "./Effects";
import GlowLine from "./GlowLine";

type SceneProps = {
  brightnessRef: RefObject<number>;
  thresholdRef: RefObject<number>;
  intensityRef: RefObject<number>;
  radiusRef: RefObject<number>;
  bloomEnabled: boolean;
  toneMapped: boolean;
  toneMapping: ToneMappingChoice;
};

const Scene = ({
  brightnessRef,
  thresholdRef,
  intensityRef,
  radiusRef,
  bloomEnabled,
  toneMapped,
  toneMapping,
}: SceneProps) => {
  return (
    <Canvas orthographic camera={{ position: [0, 0, 10], zoom: 250 }}>
      <color attach="background" args={[CANVAS_BG_COLOR]} />

      <GlowLine
        points={GLYPH_POINTS}
        color={GLYPH_COLOR}
        brightnessRef={brightnessRef}
        toneMapped={toneMapped}
        jumps={GLYPH_JUMPS}
      />
      <GlowLine
        points={STAR_POINTS}
        color={STAR_COLOR}
        brightnessRef={brightnessRef}
        toneMapped={toneMapped}
      />

      {bloomEnabled && (
        <Effects
          thresholdRef={thresholdRef}
          intensityRef={intensityRef}
          radiusRef={radiusRef}
          toneMapping={toneMapping}
        />
      )}
    </Canvas>
  );
};

export default Scene;
