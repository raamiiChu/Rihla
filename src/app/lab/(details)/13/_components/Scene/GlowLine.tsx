import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Color, CustomBlending, MaxEquation } from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { BRIGHTNESS } from "../../_data/line";
import { LINE_WIDTH, type WidthMode } from "../../_data/widths";

/** One RGB per point, all the same colour. */
const fillColor = (pointCount: number, hex: string) => {
  const rgb = new Color(hex).toArray();
  const colors = new Float32Array(pointCount * 3);
  for (let i = 0; i < pointCount; i++) {
    colors.set(rgb, i * 3);
  }
  return colors;
};

/** Max blending, HDR colour, pixel/world width: unit 12's material. */
const createMaterial = (widthMode: WidthMode) => {
  const material = new LineMaterial({
    linewidth: LINE_WIDTH[widthMode],
    vertexColors: true,
    blending: CustomBlending,
    blendEquation: MaxEquation,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    worldUnits: widthMode === "world",
  });
  material.color.setScalar(BRIGHTNESS);
  return material;
};

type GlowLineProps = {
  points: Float32Array;
  /** sRGB hex; the vertex colours. */
  color: string;
  widthMode: WidthMode;
  /** Called once every material has been drawn. */
  onWarmedUp: () => void;
};

const GlowLine = ({ points, color, widthMode, onWarmedUp }: GlowLineProps) => {
  const size = useThree((state) => state.size);

  const { line, materials } = useMemo<{
    line: Line2;
    materials: Record<WidthMode, LineMaterial>;
  }>(() => {
    const geometry = new LineGeometry();
    geometry.setPositions(points);
    geometry.setColors(fillColor(points.length / 3, color));

    const pixelMaterial = createMaterial("pixel");
    const worldMaterial = createMaterial("world");
    const line = new Line2(geometry, pixelMaterial);

    return {
      line,
      materials: {
        pixel: pixelMaterial,
        world: worldMaterial,
      },
    };
  }, [points, color]);

  useEffect(() => {
    // Only pixel mode reads resolution; world is updated too as a safeguard.
    Object.values(materials).forEach((material) => {
      material.resolution.set(size.width, size.height);
    });
  }, [materials, size]);

  useEffect(() => {
    return () => {
      line.geometry.dispose();
      Object.values(materials).forEach((material) => {
        material.dispose();
      });
    };
  }, [line, materials]);

  useEffect(() => {
    line.material = materials[widthMode];
  }, [line, widthMode, materials]);

  // Warm-up: frame i puts on material i. The composer draws after this
  // callback (priority 1 > 0), so by frame i + 1 material i has been drawn.
  const warmUpFrame = useRef(0);

  useFrame(() => {
    const order = Object.values(materials);
    const frame = warmUpFrame.current;
    if (frame > order.length) {
      return;
    }

    if (frame < order.length) {
      line.material = order[frame];
    } else {
      line.material = materials[widthMode];
      onWarmedUp();
    }
    warmUpFrame.current = frame + 1;
  });

  return <primitive object={line} frustumCulled={false} />;
};

export default GlowLine;
