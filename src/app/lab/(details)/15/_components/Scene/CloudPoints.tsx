import { useFrame } from "@react-three/fiber";
import { type RefObject, useMemo, useRef } from "react";
import {
  type BufferAttribute,
  Color,
  CustomBlending,
  MathUtils,
  MaxEquation,
  type PointsMaterial,
} from "three";
import {
  GLOBE_CLOUD_BRIGHTNESS,
  GLOBE_LAND_POINTS,
  GLOBE_POINT_BRIGHTNESS,
  GLOBE_POINT_COLOR,
  GLOBE_POINT_SIZE,
  GLOBE_SCATTER,
} from "@/data/globe";
import { STOPS } from "@/data/stops";
import {
  createDotMotion,
  createRipple,
  type DotLayout,
  type DotLines,
  getDotMotion,
  moveDots,
} from "@/lib/globe/dots";
import { createScatter } from "@/lib/globe/scatter";
import { createLineTransition } from "@/lib/timeline/line";
import { STAR_LINE } from "../../_data/shape";
import { getDemoTransition } from "../../_data/transition";

const POINT_COLOR = new Color(GLOBE_POINT_COLOR);
const LINES: DotLines = { path: null, shape: STAR_LINE };

const _transition = createLineTransition();
const _motion = createDotMotion();

type CloudPointsProps = {
  /** 0–1 across both steps. Read in useFrame. */
  progressRef: RefObject<number>;
  /** Whether each dot waits by its distance from the station, or all move at once. */
  ripple: boolean;
};

/**
 * The site's dots (`GlobePoints`) without the stations around them: the land
 * dots of one globe, which scatter into the cloud and gather onto the star. The
 * same `getDotMotion` and `moveDots` as the site, driven by a slider instead
 * of scroll.
 */
const CloudPoints = ({ progressRef, ripple }: CloudPointsProps) => {
  const materialRef = useRef<PointsMaterial>(null);
  const attributeRef = useRef<BufferAttribute>(null);
  const written = useRef({ value: -1, ripple });

  const { positions, layouts } = useMemo(() => {
    const count = GLOBE_LAND_POINTS.length / 3;
    const scatter = createScatter(
      count,
      GLOBE_SCATTER.minDistance,
      GLOBE_SCATTER.maxDistance,
      GLOBE_SCATTER.seed,
    );
    const { lat, lon } = STOPS.tangier.coordinates;
    const byDistance = createRipple(GLOBE_LAND_POINTS, lat, lon, scatter);
    const base = { land: GLOBE_LAND_POINTS, scatter };

    // Same landing places, but every dot starts at the same moment.
    const together: DotLayout = {
      ...base,
      ripple: { ...byDistance, delays: new Float32Array(count).fill(0.5) },
    };
    const rippled: DotLayout = { ...base, ripple: byDistance };

    return {
      positions: new Float32Array(GLOBE_LAND_POINTS),
      layouts: { rippled, together },
    };
  }, []);

  useFrame(() => {
    const material = materialRef.current;
    const attribute = attributeRef.current;
    if (!material || !attribute) {
      return;
    }

    const value = progressRef.current;
    getDotMotion(getDemoTransition(value, _transition), _motion);

    material.color
      .copy(POINT_COLOR)
      .multiplyScalar(
        MathUtils.lerp(
          GLOBE_POINT_BRIGHTNESS.tangier,
          GLOBE_CLOUD_BRIGHTNESS,
          _motion.cloudy,
        ) * _motion.visible,
      );

    // Only rewrite the positions when something that moves them changed.
    const last = written.current;
    if (last.value === value && last.ripple === ripple) {
      return;
    }

    moveDots(
      ripple ? layouts.rippled : layouts.together,
      LINES,
      _motion,
      positions,
    );
    attribute.needsUpdate = true;
    last.value = value;
    last.ripple = ripple;
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          ref={attributeRef}
          args={[positions, 3]}
          attach="attributes-position"
        />
      </bufferGeometry>
      <pointsMaterial
        ref={materialRef}
        color="black"
        size={GLOBE_POINT_SIZE}
        sizeAttenuation={false}
        blending={CustomBlending}
        blendEquation={MaxEquation}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
};

export default CloudPoints;
