import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo } from "react";
import {
  Color,
  CustomBlending,
  type InterleavedBufferAttribute,
  MathUtils,
  MaxEquation,
} from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { HIDDEN_COLOR, LINE_COLOR, LINE_RGB } from "../../_data/colors";
import { CROSSFADE_HANDOFF } from "../../_data/crossfade";

/** In pixels: `LineMaterial` measures width on screen unless `worldUnits`. */
const LINE_WIDTH = 2;

const HIDDEN_RGB = new Color(HIDDEN_COLOR);

/** One RGB per point, all the same colour, laid out like the positions. */
const fillColour = (pointCount: number, hex: string) => {
  // Converts the sRGB hex to the linear values the shader works in.
  const rgb = new Color(hex).toArray();
  const colours = new Float32Array(pointCount * 3);
  for (let i = 0; i < pointCount; i++) {
    colours.set(rgb, i * 3);
  }
  return colours;
};

type GlowLineProps = {
  /** Shared with `GlowPoints`; never written to. */
  points: Float32Array;
  /** 0 (nothing drawn) to 1 (the whole line). */
  revealRef: RefObject<number>;
  /** 0 (all line) to 1 (all points): the line fades out as it rises. */
  crossfadeRef: RefObject<number>;
  /** Each jump between contours, as fractions of the line's length. */
  jumps: { start: number; end: number }[];
  /** Whether the jumps are written black. */
  jumpsHidden: boolean;
};

/**
 * The calligraphy as one open `Line2`, shown and hidden by colour alone.
 */
const GlowLine = ({
  points,
  revealRef,
  crossfadeRef,
  jumps,
  jumpsHidden,
}: GlowLineProps) => {
  const pointCount = points.length / 3;
  const segmentCount = pointCount - 1;
  const size = useThree((state) => state.size);

  const line = useMemo(() => {
    const geometry = new LineGeometry();
    geometry.setPositions(points);
    geometry.setColors(fillColour(pointCount, LINE_COLOR));

    // Max blending keeps the brighter colour: black vanishes, and the joins,
    // where segments overlap, stay gold instead of adding up towards white.
    // It ignores opacity, so fade by scaling `color`, which the vertex
    // colours are multiplied by.
    const material = new LineMaterial({
      linewidth: LINE_WIDTH,
      vertexColors: true,
      color: "#ffffff",
      blending: CustomBlending,
      blendEquation: MaxEquation,
      transparent: true,
      depthWrite: false,
    });

    return new Line2(geometry, material);
  }, [pointCount, points]);

  useEffect(() => {
    line.material.resolution.set(size.width, size.height);
  }, [line, size]);

  // R3F does not dispose objects handed to it through <primitive>.
  useEffect(() => {
    return () => {
      line.geometry.dispose();
      line.material.dispose();
    };
  }, [line]);

  useEffect(() => {
    const { data: colorBuffer } = line.geometry.attributes
      .instanceColorStart as InterleavedBufferAttribute;

    const currentColor = jumpsHidden ? HIDDEN_RGB : LINE_RGB;
    const { array: colorArray } = colorBuffer;
    for (const jump of jumps) {
      // Widened to whole segments: losing a sliver of stroke beats a stub of jump.
      const firstSegment = Math.floor(jump.start * segmentCount);
      const lastSegment = Math.ceil(jump.end * segmentCount);
      for (let i = firstSegment; i < lastSegment; i++) {
        const segmentOffset = i * 6;
        currentColor.toArray(colorArray, segmentOffset);
        currentColor.toArray(colorArray, segmentOffset + 3);
      }
    }

    colorBuffer.needsUpdate = true;
  }, [jumps, jumpsHidden, segmentCount, line]);

  useFrame(() => {
    // Draws only the first segments, from the right. No buffer changes, so no
    // needsUpdate; floored, as there is no half a segment.
    line.geometry.instanceCount = Math.floor(revealRef.current * segmentCount);

    const crossfade = crossfadeRef.current;
    const lineBrightness =
      1 - MathUtils.smoothstep(crossfade, CROSSFADE_HANDOFF, 1);
    line.material.color.setScalar(lineBrightness);
  });

  return <primitive object={line} frustumCulled={false} />;
};

export default GlowLine;
