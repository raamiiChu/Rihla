import { Canvas } from "@react-three/fiber";
import type { RefObject } from "react";
import { CANVAS_BG_COLOR } from "@/app/lab/const";
import type { PointCount } from "../../_data/counts";
import type { GlyphKey } from "../../_data/glyphs";
import GlyphLine from "./GlyphLine";

type SceneProps = {
  /** Which word to draw. */
  glyph: GlyphKey;
  /** Which JSON to draw: the calligraphy sampled to this many points. */
  pointCount: PointCount;
  /** 0 (calligraphy) to 1 (star). Read it in useFrame; it never re-renders. */
  morphProgressRef: RefObject<number>;
};

const Scene = ({ glyph, pointCount, morphProgressRef }: SceneProps) => {
  return (
    <Canvas orthographic camera={{ position: [0, 0, 10], zoom: 250 }}>
      <color attach="background" args={[CANVAS_BG_COLOR]} />

      {/* Rebuilt when the word or the count changes: different data, and for
          a new count buffers of a different size, so the old ones are thrown
          away whole. */}
      <GlyphLine
        key={`${glyph}-${pointCount}`}
        glyph={glyph}
        pointCount={pointCount}
        morphProgressRef={morphProgressRef}
      />
    </Canvas>
  );
};

export default Scene;
