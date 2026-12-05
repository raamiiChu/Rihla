import { useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { type ComponentRef, type RefObject, useRef } from "react";
import { HalfFloatType } from "three";
import { INTENSITY, RADIUS, THRESHOLD } from "../../_data/controls";

type EffectsProps = {
  thresholdRef: RefObject<number>;
  intensityRef: RefObject<number>;
  radiusRef: RefObject<number>;
};

/** The postprocessing chain: Bloom, driven by the sliders. */
const Effects = ({ thresholdRef, intensityRef, radiusRef }: EffectsProps) => {
  const bloomRef = useRef<ComponentRef<typeof Bloom>>(null);

  useFrame(() => {
    const bloom = bloomRef.current;

    if (bloom) {
      bloom.luminanceMaterial.threshold = thresholdRef.current;
      bloom.intensity = intensityRef.current;
      bloom.mipmapBlurPass.radius = radiusRef.current;
    }
  });

  return (
    <EffectComposer frameBufferType={HalfFloatType}>
      <Bloom
        ref={bloomRef}
        luminanceThreshold={THRESHOLD.initial}
        intensity={INTENSITY.initial}
        radius={RADIUS.initial}
        mipmapBlur
      />
    </EffectComposer>
  );
};

export default Effects;
