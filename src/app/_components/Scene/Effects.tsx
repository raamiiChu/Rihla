import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { HalfFloatType } from "three";
import { BLOOM } from "@/data/effects";

/**
 * Bloom over the whole scene. A half-float frame buffer keeps colours above
 * 1, so only the line, drawn brighter than that, crosses the threshold. The
 * settings are in `src/data/effects.ts`.
 */
const Effects = () => {
  return (
    <EffectComposer frameBufferType={HalfFloatType}>
      <Bloom mipmapBlur {...BLOOM} />
    </EffectComposer>
  );
};

export default Effects;
