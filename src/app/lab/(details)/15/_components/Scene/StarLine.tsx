import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo } from "react";
import { Color, CustomBlending, MathUtils, MaxEquation } from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { GOLD_COLOR } from "@/app/lab/const";
import { CROSSFADE_HANDOFF } from "../../_data/crossfade";

const LINE_WIDTH_PX = 2;
const LINE_COLOR = new Color(GOLD_COLOR);

type StarLineProps = {
  /** Shared with `DriftPoints`; never written to. */
  points: Float32Array;
  /** 0 (all line) to 1 (all points): the line fades out as it rises. */
  crossfadeRef: RefObject<number>;
};

/** The star as one `Line2`, faded by scaling its colour (max blending ignores opacity). */
const StarLine = ({ points, crossfadeRef }: StarLineProps) => {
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
    const brightness =
      1 - MathUtils.smoothstep(crossfadeRef.current, CROSSFADE_HANDOFF, 1);
    // Copied in place: the material's color setter stores whatever it is given.
    line.material.color.copy(LINE_COLOR).multiplyScalar(brightness);
  });

  return <primitive object={line} />;
};

export default StarLine;
