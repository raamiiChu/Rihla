import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { HalfFloatType } from "three";

/** Unit 12's chain with its defaults, so the line is drawn as in production. */
const Effects = () => {
  return (
    <EffectComposer frameBufferType={HalfFloatType}>
      <Bloom mipmapBlur />
    </EffectComposer>
  );
};

export default Effects;
