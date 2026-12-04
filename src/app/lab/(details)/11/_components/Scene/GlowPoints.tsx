import { useFrame } from "@react-three/fiber";
import { type RefObject, useRef } from "react";
import {
  CustomBlending,
  MathUtils,
  MaxEquation,
  type PointsMaterial,
} from "three";
import { LINE_COLOR, LINE_RGB } from "../../_data/colors";
import { CROSSFADE_HANDOFF } from "../../_data/crossfade";

const POINT_SIZE = 5;

type GlowPointsProps = {
  /** Shared with `GlowLine`; never written to. */
  points: Float32Array;
  /** 0 (all line) to 1 (all points): the points fade in as it rises. */
  crossfadeRef: RefObject<number>;
};

/**
 * The same calligraphy as dots, to fade across with the line.
 */
const GlowPoints = ({ points, crossfadeRef }: GlowPointsProps) => {
  const materialRef = useRef<PointsMaterial>(null);

  useFrame(() => {
    const material = materialRef.current;
    if (material) {
      const crossfade = crossfadeRef.current;
      const pointBrightness = MathUtils.smoothstep(
        crossfade,
        0,
        CROSSFADE_HANDOFF,
      );
      material.color.setRGB(
        LINE_RGB.r * pointBrightness,
        LINE_RGB.g * pointBrightness,
        LINE_RGB.b * pointBrightness,
      );
    }
  });

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[points, 3]} />
      </bufferGeometry>

      <pointsMaterial
        ref={materialRef}
        color={LINE_COLOR}
        size={POINT_SIZE}
        sizeAttenuation={false}
        blending={CustomBlending}
        blendEquation={MaxEquation}
        transparent={true}
        depthWrite={false}
      />
    </points>
  );
};

export default GlowPoints;
