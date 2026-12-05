import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo } from "react";
import {
  Color,
  CustomBlending,
  type InterleavedBufferAttribute,
  MaxEquation,
} from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import type { Range } from "../../_data/shapes";

/** In pixels: `LineMaterial` measures width on screen unless `worldUnits`. */
const LINE_WIDTH = 2;

/** Shared, so a line without jumps keeps the same dependency between renders. */
const NO_JUMPS: readonly Range[] = [];

/** One RGB per point, all the same colour, in the shader's linear values. */
const fillColor = (pointCount: number, hex: string) => {
  const rgb = new Color(hex).toArray();
  const colors = new Float32Array(pointCount * 3);
  for (let i = 0; i < pointCount; i++) {
    colors.set(rgb, i * 3);
  }
  return colors;
};

/** Writes the jumps' segments black, widened to whole segments as in unit 11. */
const hideJumps = (line: Line2, jumps: readonly Range[]) => {
  const { data } = line.geometry.attributes
    .instanceColorStart as InterleavedBufferAttribute;
  const segmentCount = data.count;
  for (const jump of jumps) {
    const first = Math.floor(jump.start * segmentCount);
    const last = Math.ceil(jump.end * segmentCount);
    data.array.fill(0, first * 6, last * 6);
  }
  data.needsUpdate = true;
};

type GlowLineProps = {
  points: Float32Array;
  /** sRGB hex; the vertex colours. */
  color: string;
  /** Multiplies the colour every frame. */
  brightnessRef: RefObject<number>;
  toneMapped: boolean;
  /** Stretches written black once, so they stay hidden at any brightness. */
  jumps?: readonly Range[];
};

/** One open `Line2` with max blending, as in unit 11. */
const GlowLine = ({
  points,
  color,
  brightnessRef,
  toneMapped,
  jumps = NO_JUMPS,
}: GlowLineProps) => {
  const size = useThree((state) => state.size);

  const line = useMemo(() => {
    const geometry = new LineGeometry();
    geometry.setPositions(points);
    geometry.setColors(fillColor(points.length / 3, color));

    const material = new LineMaterial({
      linewidth: LINE_WIDTH,
      vertexColors: true,
      color: "#ffffff",
      blending: CustomBlending,
      blendEquation: MaxEquation,
      transparent: true,
      depthWrite: false,
    });

    const line = new Line2(geometry, material);
    hideJumps(line, jumps);
    return line;
  }, [points, color, jumps]);

  useEffect(() => {
    line.material.resolution.set(size.width, size.height);
  }, [line, size]);

  useEffect(() => {
    return () => {
      line.geometry.dispose();
      line.material.dispose();
    };
  }, [line]);

  useEffect(() => {
    line.material.toneMapped = toneMapped;
  }, [toneMapped, line]);

  useFrame(() => {
    line.material.color.setScalar(brightnessRef.current);
  });

  return <primitive object={line} frustumCulled={false} />;
};

export default GlowLine;
