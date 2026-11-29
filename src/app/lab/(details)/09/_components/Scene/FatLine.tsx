import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Color, type InterleavedBufferAttribute, MathUtils } from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LINE_COLOR } from "../../_data/colors";
import { POINT_COUNT, SHAPES } from "../../_data/shapes";

/** In pixels: `LineMaterial` measures width on screen unless `worldUnits`. */
const LINE_WIDTH = 4;

/**
 * `Line2` has no loop mode: N points make N − 1 segments. Repeating the first
 * point at the end adds the closing segment back to the start.
 */
const closeLoop = (points: Float32Array) => {
  const closed = new Float32Array(points.length + 3);
  closed.set(points, 0);
  closed.set(points.subarray(0, 3), points.length);
  return closed;
};

/** One RGB per point, all the same colour, laid out like the positions. */
const fillColour = (pointCount: number, hex: string) => {
  const rgb = new Color(hex).toArray();
  const colours = new Float32Array(pointCount * 3);
  for (let i = 0; i < pointCount; i++) {
    colours.set(rgb, i * 3);
  }
  return colours;
};

/**
 * The interleaved buffer `instanceStart` and `instanceEnd` both read from:
 * six floats per segment, start xyz then end xyz.
 *
 * Looked up every frame on purpose, never kept: `setPositions()` swaps in a
 * new buffer, and a reference saved earlier would go stale, so writes would
 * land in a buffer nothing draws any more. The lookup is a few property reads
 * and allocates nothing. The cast is safe: `setPositions()` always builds
 * `instanceStart` as an `InterleavedBufferAttribute`.
 */
const getSegmentBuffer = (geometry: LineGeometry) => {
  return (geometry.attributes.instanceStart as InterleavedBufferAttribute).data;
};

type FatLineProps = {
  /** Calls `setPositions()` every frame instead of writing the buffers. */
  rebuildEveryFrame: boolean;
};

/**
 * The morph from unit 08, drawn as a thick `Line2`, morphing back and forth
 * on its own so a memory profile has something to record.
 */
const FatLine = ({ rebuildEveryFrame }: FatLineProps) => {
  const size = useThree((state) => state.size);

  const output = useMemo(() => {
    return new Float32Array(POINT_COUNT * 3);
  }, []);

  const line = useMemo(() => {
    const positions = closeLoop(SHAPES.CIRCLE);

    const geometry = new LineGeometry();
    geometry.setPositions(positions);
    geometry.setColors(fillColour(POINT_COUNT + 1, LINE_COLOR));

    const material = new LineMaterial({
      linewidth: LINE_WIDTH,
      vertexColors: true,
      color: "#ffffff",
    });

    return new Line2(geometry, material);
  }, []);

  useEffect(() => {
    line.material.resolution.set(size.width, size.height);
  }, [line, size]);

  useEffect(() => {
    return () => {
      line.geometry.dispose();
      line.material.dispose();
    };
  }, [line]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;

    const from = SHAPES.CIRCLE;
    const to = SHAPES.STAR;
    const fraction = (Math.sin(time) + 1) / 2;

    for (let i = 0; i < output.length; i++) {
      output[i] = MathUtils.lerp(from[i], to[i], fraction);
    }

    if (rebuildEveryFrame) {
      line.geometry.setPositions(closeLoop(output));
      return;
    }

    const segmentBuffer = getSegmentBuffer(line.geometry);
    const { array: segmentArray } = segmentBuffer;
    for (let i = 0; i < POINT_COUNT; i++) {
      const startOffset = i * 3;
      const endOffset = ((i + 1) % POINT_COUNT) * 3;
      const segmentOffset = i * 6;

      segmentArray[segmentOffset] = output[startOffset];
      segmentArray[segmentOffset + 1] = output[startOffset + 1];
      segmentArray[segmentOffset + 2] = output[startOffset + 2];
      segmentArray[segmentOffset + 3] = output[endOffset];
      segmentArray[segmentOffset + 4] = output[endOffset + 1];
      segmentArray[segmentOffset + 5] = output[endOffset + 2];
    }

    segmentBuffer.needsUpdate = true;
  });

  return <primitive object={line} frustumCulled={false} />;
};

export default FatLine;
