import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  Color,
  CustomBlending,
  MaxEquation,
  type Sprite,
  type SpriteMaterial,
} from "three";
import { createGlowTexture } from "@/app/_utils/glowTexture";
import {
  GLOBE_FLOW,
  GLOBE_LIGHTING,
  GLOBE_MARKER_BRIGHTNESS,
} from "@/data/globe";
import {
  STATION_GLOBE_PLACEMENTS,
  STATION_GLOBE_ROUTES,
} from "@/data/placements";
import { STOPS } from "@/data/stops";
import { STATION_WEIGHTS } from "@/data/timeline";
import { useLineTransition } from "@/hooks/useLineTransition";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { getFlowHead } from "@/lib/line/flow";
import {
  createLineTransition,
  getLitFraction,
  getStateWeight,
} from "@/lib/timeline/line";
import { useScrollStore } from "@/stores/scroll";

const FLOW_STATION = "fez";
const ROUTE = STATION_GLOBE_ROUTES[FLOW_STATION];
const POINTS = ROUTE.length / 3;
const RADIUS = STATION_GLOBE_PLACEMENTS[FLOW_STATION].scale;

const _transition = createLineTransition();

/**
 * The glow at the head of the finale's light, the front of the lighting up
 * and then the flow's head: a sprite that runs along the route in world
 * space (the route is already placed there) while the finale's globe shows.
 * Gone when the head has run off the end, or under reduced motion.
 */
const FlowHead = () => {
  const spriteRef = useRef<Sprite>(null);
  const materialRef = useRef<SpriteMaterial>(null);
  const texture = useMemo(createGlowTexture, []);
  const color = useMemo(
    () => new Color(STOPS[FLOW_STATION].palette.accent),
    [],
  );
  const reducedMotion = useRef(false);
  reducedMotion.current = usePrefersReducedMotion();

  const readTransition = useLineTransition();

  useFrame((state) => {
    const sprite = spriteRef.current;
    const material = materialRef.current;
    if (!sprite || !material) {
      return;
    }

    const { progress } = useScrollStore.getState();
    readTransition(progress, _transition);
    const weight =
      STATION_WEIGHTS[_transition.stationIndex].id === FLOW_STATION
        ? getStateWeight(_transition, "globe")
        : 0;
    // While the route lights up the head is its front; once lit, the flow's.
    const lit = getLitFraction(_transition, GLOBE_LIGHTING.span);
    let head: number | null;
    if (lit < 1) {
      head = lit > 0 ? lit : null;
    } else {
      head = reducedMotion.current
        ? null
        : getFlowHead(state.clock.elapsedTime, GLOBE_FLOW.timing);
    }

    if (weight <= 0 || head === null || head > 1) {
      sprite.visible = false;
      return;
    }

    const at = head * (POINTS - 1);
    const index = Math.min(POINTS - 2, Math.floor(at));
    const t = at - index;
    const o = index * 3;
    sprite.position.set(
      ROUTE[o] + (ROUTE[o + 3] - ROUTE[o]) * t,
      ROUTE[o + 1] + (ROUTE[o + 4] - ROUTE[o + 1]) * t,
      ROUTE[o + 2] + (ROUTE[o + 5] - ROUTE[o + 2]) * t,
    );
    sprite.visible = true;
    material.color.copy(color).multiplyScalar(GLOBE_MARKER_BRIGHTNESS * weight);
  });

  return (
    <sprite
      ref={spriteRef}
      scale={GLOBE_FLOW.headSize * RADIUS}
      visible={false}
    >
      <spriteMaterial
        ref={materialRef}
        map={texture}
        blending={CustomBlending}
        blendEquation={MaxEquation}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </sprite>
  );
};

export default FlowHead;
