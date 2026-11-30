import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef } from "react";
import {
  type BufferAttribute,
  Color,
  type InterleavedBufferAttribute,
  MathUtils,
} from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LINE_COLOR, START_COLOR } from "../../_data/colors";
import type { PointCount } from "../../_data/counts";
import { GLYPHS, type GlyphKey } from "../../_data/glyphs";
import { STARS } from "../../_data/shapes";

/** In pixels: `LineMaterial` measures width on screen unless `worldUnits`. */
const LINE_WIDTH = 2;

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

type GlyphLineProps = {
  glyph: GlyphKey;
  pointCount: PointCount;
  /** 0 (calligraphy) to 1 (star). */
  morphProgressRef: RefObject<number>;
};

/**
 * A word from `pnpm lab:10`, morphing into the star {8/3} with the slider, as
 * one thick `Line2` (unit 09). Its first point is marked, to check the line
 * runs right to left and that `align` starts the star near the same place.
 */
const GlyphLine = ({
  glyph: glyphKey,
  pointCount,
  morphProgressRef,
}: GlyphLineProps) => {
  const size = useThree((state) => state.size);
  const glyph = GLYPHS[glyphKey][pointCount].points;
  const star = STARS[glyphKey][pointCount];

  // Each frame's blend of the two, before it is copied into the segments.
  const output = useMemo(() => new Float32Array(pointCount * 3), [pointCount]);

  // Open, unlike units 08 and 09: N points make N − 1 segments, and joining
  // the last back to the first would draw a line right across the word.
  // Rebuilt only when the word or the count changes, as the parent keys this
  // component by both.
  const line = useMemo(() => {
    const geometry = new LineGeometry();
    geometry.setPositions(glyph);
    geometry.setColors(fillColour(glyph.length / 3, LINE_COLOR));

    // White, because the vertex colours are multiplied by it.
    const material = new LineMaterial({
      linewidth: LINE_WIDTH,
      vertexColors: true,
      color: "#ffffff",
    });

    return new Line2(geometry, material);
  }, [glyph]);

  // The marker's one point, its own small array: it follows output's first
  // point each frame, so it cannot be a view of the calligraphy.
  const marker = useMemo(() => glyph.slice(0, 3), [glyph]);
  const markerAttributeRef = useRef<BufferAttribute>(null);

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

  useFrame(() => {
    const fraction = MathUtils.smoothstep(morphProgressRef.current, 0, 1);

    for (let i = 0; i < output.length; i++) {
      output[i] = MathUtils.lerp(glyph[i], star[i], fraction);
    }

    const segmentBuffer = (
      line.geometry.attributes.instanceStart as InterleavedBufferAttribute
    ).data;
    const { array: segmentArray } = segmentBuffer;

    // Open: segment i runs from point i to point i + 1, and the last point
    // starts none, so no wrapping back to 0.
    const segmentCount = pointCount - 1;
    for (let i = 0; i < segmentCount; i++) {
      const startOffset = i * 3;
      const endOffset = startOffset + 3;
      const segmentOffset = i * 6;

      segmentArray[segmentOffset] = output[startOffset];
      segmentArray[segmentOffset + 1] = output[startOffset + 1];
      segmentArray[segmentOffset + 2] = output[startOffset + 2];
      segmentArray[segmentOffset + 3] = output[endOffset];
      segmentArray[segmentOffset + 4] = output[endOffset + 1];
      segmentArray[segmentOffset + 5] = output[endOffset + 2];
    }

    segmentBuffer.needsUpdate = true;

    const markerAttribute = markerAttributeRef.current;
    if (markerAttribute) {
      // Three writes rather than `set(output.subarray(0, 3))`, which would
      // make a new view every frame.
      const markerArray = markerAttribute.array;
      markerArray[0] = output[0];
      markerArray[1] = output[1];
      markerArray[2] = output[2];
      markerAttribute.needsUpdate = true;
    }
  });

  return (
    <>
      <primitive object={line} frustumCulled={false} />

      {/* Drawn after the line, so the marker sits on top of it. A single
          point that moves: its bounding sphere would never be updated. */}
      <points renderOrder={1} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute
            ref={markerAttributeRef}
            attach="attributes-position"
            args={[marker, 3]}
          />
        </bufferGeometry>
        <pointsMaterial color={START_COLOR} size={10} sizeAttenuation={false} />
      </points>
    </>
  );
};

export default GlyphLine;
