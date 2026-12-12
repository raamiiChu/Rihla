import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, CustomBlending, MaxEquation, type ShaderMaterial } from "three";
import { STAR_BRIGHTNESS, STAR_FIELD, STAR_TINTS } from "@/data/stars";
import { createStarField } from "@/lib/stars/field";

const VERTEX = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  uniform float uPixelRatio;
  varying float vStrength;
  varying vec3 vColor;

  void main() {
    // Straight into clip space, as far back as it goes: the camera, its zoom
    // and its offset do not touch the sky, so it stays where the draft has it.
    gl_Position = vec4(position.xy, 0.9999, 1.0);
    // A star under a pixel is a pixel, dimmer.
    gl_PointSize = max(aSize, 1.0) * uPixelRatio;
    vStrength = min(aSize, 1.0);
    vColor = aColor;
  }
`;

const FRAGMENT = /* glsl */ `
  varying float vStrength;
  varying vec3 vColor;

  void main() {
    if (length(gl_PointCoord - 0.5) > 0.5) {
      discard;
    }
    gl_FragColor = vec4(vColor * vStrength, 1.0);
  }
`;

/**
 * The stars: one static screen-space layer. Max blending and no depth write
 * like the rest, but the depth test stays on, so the globe's occluder hides
 * the stars behind it. Reads no scroll state, so nothing moves under reduced
 * motion either.
 */
const StarField = () => {
  const materialRef = useRef<ShaderMaterial>(null);

  const { positions, sizes, colors, uniforms } = useMemo(() => {
    const { positions, sizes, brightness, tints } = createStarField(
      STAR_FIELD.count,
      STAR_FIELD.minSize,
      STAR_FIELD.maxSize,
      STAR_FIELD.seed,
    );

    // Each star's colour: its tint along the ramp of stops, at its brightness.
    const stops = STAR_TINTS.map((hex) => new Color(hex));
    const color = new Color();
    const colors = new Float32Array(sizes.length * 3);
    for (let i = 0; i < sizes.length; i++) {
      const along = tints[i] * (stops.length - 1);
      const from = Math.min(Math.floor(along), stops.length - 2);
      color
        .lerpColors(stops[from], stops[from + 1], along - from)
        .multiplyScalar(
          STAR_BRIGHTNESS.min +
            (STAR_BRIGHTNESS.max - STAR_BRIGHTNESS.min) * brightness[i],
        )
        .toArray(colors, i * 3);
    }

    return {
      positions,
      sizes,
      colors,
      uniforms: { uPixelRatio: { value: 1 } },
    };
  }, []);

  // R3F copies the uniforms, so the live value is written to the material's.
  useFrame((state) => {
    const material = materialRef.current;
    if (material) {
      material.uniforms.uPixelRatio.value = state.viewport.dpr;
    }
  });

  return (
    <points frustumCulled={false} renderOrder={-2}>
      <bufferGeometry>
        <bufferAttribute args={[positions, 3]} attach="attributes-position" />
        <bufferAttribute args={[sizes, 1]} attach="attributes-aSize" />
        <bufferAttribute args={[colors, 3]} attach="attributes-aColor" />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        vertexShader={VERTEX}
        fragmentShader={FRAGMENT}
        uniforms={uniforms}
        blending={CustomBlending}
        blendEquation={MaxEquation}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
};

export default StarField;
