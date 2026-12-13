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
import { GLOBE_GLOW_BRIGHTNESS, GLOBE_GLOW_RADIUS } from "@/data/globe";
import { STOPS } from "@/data/stops";
import { STATION_WEIGHTS } from "@/data/timeline";
import { useLineTransition } from "@/hooks/useLineTransition";
import { createLineTransition, getStateWeight } from "@/lib/timeline/line";
import { useScrollStore } from "@/stores/scroll";

const _transition = createLineTransition();
const _color = new Color();

/**
 * A grey ring across the texture's radius: dark at the centre, a peak at the
 * globe's rim and gone at the edge. The inside is hidden by the occluder.
 */
const createRingTexture = () => {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    const half = size / 2;
    const rim = 0.985 / GLOBE_GLOW_RADIUS;
    const gradient = context.createRadialGradient(
      half,
      half,
      0,
      half,
      half,
      half,
    );
    gradient.addColorStop(0, "#000");
    gradient.addColorStop(rim * 0.85, "#000");
    gradient.addColorStop(rim, "#fff");
    gradient.addColorStop(1, "#000");
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  }

  return new CanvasTexture(canvas);
};

/**
 * The halo round the globe, in the station's line colour. A sprite at the
 * globe's centre, so it always faces the camera; the occluder hides its
 * middle. Fades with the globe, scaling the colour like the dots do.
 */
const GlobeGlow = () => {
  const spriteRef = useRef<Sprite>(null);
  const materialRef = useRef<SpriteMaterial>(null);
  const texture = useMemo(createRingTexture, []);

  const readTransition = useLineTransition();

  useFrame(() => {
    const sprite = spriteRef.current;
    const material = materialRef.current;
    if (!sprite || !material) {
      return;
    }

    const { progress } = useScrollStore.getState();
    readTransition(progress, _transition);
    const weight = getStateWeight(_transition, "globe");
    const id = STATION_WEIGHTS[_transition.stationIndex].id;

    sprite.visible = weight > 0;
    material.color
      .copy(_color.set(STOPS[id].palette.line))
      .multiplyScalar(GLOBE_GLOW_BRIGHTNESS * weight);
  });

  return (
    <sprite ref={spriteRef} scale={GLOBE_GLOW_RADIUS * 2} visible={false}>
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

export default GlobeGlow;
