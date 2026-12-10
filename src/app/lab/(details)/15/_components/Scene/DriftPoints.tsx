import { useFrame } from "@react-three/fiber";
import { type RefObject, useMemo, useRef } from "react";
import {
  Color,
  CustomBlending,
  MathUtils,
  MaxEquation,
  type ShaderMaterial,
} from "three";
import { GOLD_COLOR } from "@/app/lab/const";
import { CROSSFADE_HANDOFF } from "../../_data/crossfade";
import { FRAGMENT_SHADER, VERTEX_SHADER } from "../../_data/glsl";

/** Diameter in world units; about 4 px at the default camera distance. */
const POINT_WORLD_SIZE = 0.012;
const POINT_COLOR = new Color(GOLD_COLOR);
const DRIFT_RATE = 4;

type DriftPointsProps = {
  /** Shared with `StarLine`; never written to. */
  points: Float32Array;
  /** 0 (all line) to 1 (all points): the points fade in as it rises. */
  crossfadeRef: RefObject<number>;
  /** Whether the drift waits for the crossfade, or always runs at full. */
  driftLinked: boolean;
};

/**
 * The star as soft round dots that drift on the GPU once the line has gone, sized in
 * world units so they shrink with distance.
 */
const DriftPoints = ({
  points,
  crossfadeRef,
  driftLinked,
}: DriftPointsProps) => {
  const materialRef = useRef<ShaderMaterial>(null);

  // Initial values only: R3F copies each uniform into the material's own.
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new Color() },
      uPointWorldSize: { value: POINT_WORLD_SIZE },
      uViewportHeight: { value: 0 },
      uDriftAmount: { value: 0 },
    }),
    [],
  );

  useFrame((state, delta) => {
    const material = materialRef.current;
    if (!material) {
      return;
    }
    const crossfade = crossfadeRef.current;
    const brightness = MathUtils.smoothstep(crossfade, 0, CROSSFADE_HANDOFF);

    const { uColor, uTime, uViewportHeight, uDriftAmount } = material.uniforms;
    uColor.value.copy(POINT_COLOR).multiplyScalar(brightness);
    uTime.value = state.clock.elapsedTime;
    // Drawing-buffer pixels, which is what gl_PointSize counts in.
    uViewportHeight.value = state.size.height * state.gl.getPixelRatio();

    const lineHidden = crossfade >= 1;
    const targetDriftAmount = !driftLinked || lineHidden ? 1 : 0;
    uDriftAmount.value = MathUtils.damp(
      uDriftAmount.value,
      targetDriftAmount,
      DRIFT_RATE,
      delta,
    );
  });

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[points, 3]} />
      </bufferGeometry>

      <shaderMaterial
        ref={materialRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        uniforms={uniforms}
        blending={CustomBlending}
        blendEquation={MaxEquation}
        transparent={true}
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
};

export default DriftPoints;
