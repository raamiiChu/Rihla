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
  GLOBE_LIGHTING,
  GLOBE_MARKER_BRIGHTNESS,
  GLOBE_MARKER_SIZE,
  GLOBE_MARKERS,
} from "@/data/globe";
import { STOPS } from "@/data/stops";
import { STATION_WEIGHTS } from "@/data/timeline";
import { useLineTransition } from "@/hooks/useLineTransition";
import {
  createLineTransition,
  getLitFraction,
  getStateWeight,
} from "@/lib/timeline/line";
import { useScrollStore } from "@/stores/scroll";

const _transition = createLineTransition();

type Props = { id: keyof typeof GLOBE_MARKERS };

/**
 * A glowing dot on the globe where the station is: Tangier, where the story
 * starts, and Fez, where it ends. A sprite rather than a `<points>`, because
 * a point's size ignores the camera's zoom, which the framing now changes.
 * Fades with the globe, and only for its own station.
 */
const GlobeMarker = ({ id }: Props) => {
  const spriteRef = useRef<Sprite>(null);
  const materialRef = useRef<SpriteMaterial>(null);
  const texture = useMemo(createGlowTexture, []);
  const color = useMemo(() => new Color(STOPS[id].palette.accent), [id]);

  const readTransition = useLineTransition();

  useFrame(() => {
    const sprite = spriteRef.current;
    const material = materialRef.current;
    if (!sprite || !material) {
      return;
    }

    const { progress } = useScrollStore.getState();
    readTransition(progress, _transition);
    const own = STATION_WEIGHTS[_transition.stationIndex].id === id;
    // Fez's marker waits for the route to light up all the way to it.
    const reached =
      id === "fez" ? getLitFraction(_transition, GLOBE_LIGHTING.span) : 1;
    const weight = own ? getStateWeight(_transition, "globe") * reached : 0;

    sprite.visible = weight > 0;
    material.color.copy(color).multiplyScalar(GLOBE_MARKER_BRIGHTNESS * weight);
  });

  return (
    <sprite
      ref={spriteRef}
      position={GLOBE_MARKERS[id]}
      scale={GLOBE_MARKER_SIZE}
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

export default GlobeMarker;
