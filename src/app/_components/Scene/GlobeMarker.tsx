import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  CanvasTexture,
  Color,
  CustomBlending,
  MaxEquation,
  type Sprite,
  type SpriteMaterial,
} from "three";
import {
  GLOBE_MARKER_BRIGHTNESS,
  GLOBE_MARKER_SIZE,
  GLOBE_MARKERS,
} from "@/data/globe";
import { STOPS } from "@/data/stops";
import {
  STATION_DWELLS,
  STATION_RANGES,
  STATION_WEIGHTS,
} from "@/data/timeline";
import {
  createLineTransition,
  getLineTransition,
  getStateWeight,
} from "@/lib/timeline/line";
import { useScrollStore } from "@/stores/scroll";

const _transition = createLineTransition();

/** A grey radial falloff, so the sprite's colour stays the material's. */
const createGlowTexture = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  if (context) {
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "#fff");
    gradient.addColorStop(0.25, "#888");
    gradient.addColorStop(1, "#000");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  }

  return new CanvasTexture(canvas);
};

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

  useFrame(() => {
    const sprite = spriteRef.current;
    const material = materialRef.current;
    if (!sprite || !material) {
      return;
    }

    const { progress } = useScrollStore.getState();
    getLineTransition(progress, STATION_RANGES, STATION_DWELLS, _transition);
    const own = STATION_WEIGHTS[_transition.stationIndex].id === id;
    const weight = own ? getStateWeight(_transition, "globe") : 0;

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
