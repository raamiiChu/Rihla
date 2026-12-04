import { Canvas } from "@react-three/fiber";
import type { RefObject } from "react";
import { CANVAS_BG_COLOR } from "@/app/lab/const";
import { GLYPH } from "../../_data/glyph";
import GlowLine from "./GlowLine";
import GlowPoints from "./GlowPoints";

type SceneProps = {
  /** 0 (nothing drawn) to 1 (the whole line). Read in useFrame. */
  revealRef: RefObject<number>;
  /** 0 (all line) to 1 (all points). Read in useFrame. */
  crossfadeRef: RefObject<number>;
  /** Whether the jumps between contours are written black. */
  jumpsHidden: boolean;
};

const Scene = ({ revealRef, crossfadeRef, jumpsHidden }: SceneProps) => {
  return (
    <Canvas orthographic camera={{ position: [0, 0, 10], zoom: 250 }}>
      <color attach="background" args={[CANVAS_BG_COLOR]} />

      {/* Both read the same points: the line and the dots must sit exactly
          on top of each other while they fade across. */}
      <GlowLine
        points={GLYPH.points}
        revealRef={revealRef}
        crossfadeRef={crossfadeRef}
        jumps={GLYPH.jumps}
        jumpsHidden={jumpsHidden}
      />
      <GlowPoints points={GLYPH.points} crossfadeRef={crossfadeRef} />
    </Canvas>
  );
};

export default Scene;
