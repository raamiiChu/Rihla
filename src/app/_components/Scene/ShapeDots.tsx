import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, CustomBlending, MaxEquation, type ShaderMaterial } from "three";
import {
  SHAPE_DOT_BRIGHTNESS,
  SHAPE_DOT_GLOW,
  STATION_WORLD_DOTS,
} from "@/data/line";
import { STOPS } from "@/data/stops";
import { STATION_WEIGHTS, type StationId } from "@/data/timeline";
import { useLineTransition } from "@/hooks/useLineTransition";
import { createLineMix, getLineMix } from "@/lib/line/mix";
import { createLineTransition } from "@/lib/timeline/line";
import { useScrollStore } from "@/stores/scroll";

const VERTEX = /* glsl */ `
  attribute float aRadius;
  uniform float uViewportHeight;
  uniform float uGlow;

  void main() {
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = clip;
    // World units to pixels: the projection's scale (zoom and offset
    // included) over the depth, times half the buffer's height.
    gl_PointSize = aRadius * uGlow * 2.0 * projectionMatrix[1][1]
      * uViewportHeight * 0.5 / clip.w;
  }
`;

// The draft's glow: the accent at the core, the line colour a third of the
// way out, nothing at the edge.
const FRAGMENT = /* glsl */ `
  uniform vec3 uLine;
  uniform vec3 uAccent;
  uniform float uBrightness;

  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) {
      discard;
    }
    float strength = d < 0.35 ? mix(0.95, 0.5, d / 0.35) : 0.5 * (1.0 - (d - 0.35) / 0.65);
    vec3 colour = mix(uAccent, uLine, smoothstep(0.0, 0.35, d));
    gl_FragColor = vec4(colour * strength * uBrightness, 1.0);
  }
`;

const _transition = createLineTransition();
const _mix = createLineMix();

type ShapeDotsProps = { id: StationId };

/**
 * The dots beside one station's line (the Maldives' islands): they light and
 * fade exactly as the shape does, so they come with the line the point cloud
 * gathers onto and go with it. Soft round points, Max blending and HDR colour
 * like the line, sized in world units so they swell as the camera nears.
 */
const ShapeDots = ({ id }: ShapeDotsProps) => {
  const materialRef = useRef<ShaderMaterial>(null);
  const dots = STATION_WORLD_DOTS[id];

  const uniforms = useMemo(() => {
    const { line, accent } = STOPS[id].palette;

    return {
      uLine: { value: new Color(line) },
      uAccent: { value: new Color(accent) },
      uBrightness: { value: 0 },
      uGlow: { value: SHAPE_DOT_GLOW },
      uViewportHeight: { value: 1 },
    };
  }, [id]);

  // R3F copies the uniforms, so the live values go to the material's.
  const readTransition = useLineTransition();

  useFrame((state) => {
    const material = materialRef.current;
    if (!material) {
      return;
    }

    const { progress } = useScrollStore.getState();
    readTransition(progress, _transition);
    getLineMix(_transition, true, _mix);

    const here = STATION_WEIGHTS[_transition.stationIndex].id === id;
    material.uniforms.uBrightness.value =
      here && _mix.source === "shape"
        ? _mix.brightness * SHAPE_DOT_BRIGHTNESS
        : 0;
    material.uniforms.uViewportHeight.value =
      state.size.height * state.viewport.dpr;
  });

  if (!dots) {
    return null;
  }

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute args={[dots.points, 3]} attach="attributes-position" />
        <bufferAttribute args={[dots.radii, 1]} attach="attributes-aRadius" />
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

export default ShapeDots;
