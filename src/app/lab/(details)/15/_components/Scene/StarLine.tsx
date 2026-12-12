import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo } from "react";
import { Color, CustomBlending, MaxEquation } from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { GOLD_COLOR } from "@/app/lab/const";
import { createLineMix, getLineMix } from "@/lib/line/mix";
import { createLineTransition } from "@/lib/timeline/line";
import { getDemoTransition } from "../../_data/transition";

const LINE_WIDTH_PX = 2;
const LINE_COLOR = new Color(GOLD_COLOR);

const _transition = createLineTransition();
const _mix = createLineMix();

type StarLineProps = {
  /** The star on the unit sphere; never written to. */
  points: Float32Array;
  /** 0–1 across both steps. Read in useFrame. */
  progressRef: RefObject<number>;
};

/**
 * The star as one `Line2`, lit by the site's `getLineMix`: dark until the dots
 * have gathered onto it, then it lights as they hand it over. Faded by scaling
 * its colour, since max blending ignores opacity.
 */
const StarLine = ({ points, progressRef }: StarLineProps) => {
  const size = useThree((state) => state.size);

  const line = useMemo(() => {
    const geometry = new LineGeometry();
    geometry.setPositions(points);

    const material = new LineMaterial({
      linewidth: LINE_WIDTH_PX,
      blending: CustomBlending,
      blendEquation: MaxEquation,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });

    return new Line2(geometry, material);
  }, [points]);

  useEffect(() => {
    line.material.resolution.set(size.width, size.height);
  }, [line, size]);

  useEffect(() => {
    return () => {
      line.geometry.dispose();
      line.material.dispose();
    };
  }, [line]);

  useFrame(() => {
    getDemoTransition(progressRef.current, _transition);
    getLineMix(_transition, true, _mix);

    // The first half is the globe breaking up: there is no line yet.
    const brightness = _transition.to === "shape" ? _mix.brightness : 0;
    // Copied in place: the material's color setter stores whatever it is given.
    line.material.color.copy(LINE_COLOR).multiplyScalar(brightness);
  });

  return <primitive object={line} />;
};

export default StarLine;
