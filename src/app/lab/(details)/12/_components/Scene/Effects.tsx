import { useFrame } from "@react-three/fiber";
import {
  Bloom,
  EffectComposer,
  ToneMapping,
} from "@react-three/postprocessing";
import { type ComponentRef, type RefObject, useRef } from "react";
import { HalfFloatType } from "three";
import {
  INTENSITY,
  RADIUS,
  THRESHOLD,
  TONE_MAPPING_MODES,
  type ToneMappingChoice,
} from "../../_data/controls";

type EffectsProps = {
  thresholdRef: RefObject<number>;
  intensityRef: RefObject<number>;
  radiusRef: RefObject<number>;
  toneMapping: ToneMappingChoice;
};

/** The postprocessing chain: Bloom, driven by the sliders, then tone mapping. */
const Effects = ({
  thresholdRef,
  intensityRef,
  radiusRef,
  toneMapping,
}: EffectsProps) => {
  const bloomRef = useRef<ComponentRef<typeof Bloom>>(null);
  const mode = TONE_MAPPING_MODES[toneMapping];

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
      {/* After Bloom, so Bloom still sees values above 1. */}
      {mode !== null && <ToneMapping mode={mode} />}
    </EffectComposer>
  );
};

export default Effects;
