import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { HalfFloatType } from "three";

/**
 * Bloom over the whole scene. A half-float frame buffer keeps colours above
 * 1, so only the line, drawn brighter than that, crosses the threshold.
 */
const Effects = () => {
  return (
    <EffectComposer frameBufferType={HalfFloatType}>
      <Bloom mipmapBlur />
    </EffectComposer>
  );
};

export default Effects;
