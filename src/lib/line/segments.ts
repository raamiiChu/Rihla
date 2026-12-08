/** Floats per segment in `Line2`'s instance buffer: start xyz, end xyz. */
export const SEGMENT_STRIDE = 6;

/**
 * Writes a run of points into `Line2`'s instance buffer, where segment i is
 * `[startX, startY, startZ, endX, endY, endZ]` and runs from point i to point
 * i + 1. A closed line has one more segment, from the last point back to the
 * first. Floats past the last segment are left as they are: draw only the
 * segments written by setting the geometry's `instanceCount` to the result.
 * Runs every frame, so it allocates nothing.
 *
 * @param points `[x0, y0, z0, x1, y1, z1, ...]`, at least two points.
 * @param out The geometry's interleaved `instanceStart`/`instanceEnd` array,
 * with room for every segment.
 * @returns How many segments were written: n − 1 open, n closed.
 * @throws {RangeError} When `points` is not whole points, holds fewer than
 * two, or `out` is too short.
 */
export const writeSegments = (
  points: Float32Array,
  closed: boolean,
  out: Float32Array,
): number => {
  if (points.length % 3 !== 0) {
    throw new RangeError(
      `writeSegments: points.length must be a multiple of 3, got ${points.length}`,
    );
  }

  const pointCount = points.length / 3;
  if (pointCount < 2) {
    throw new RangeError(
      `writeSegments: points must be at least, 2, got ${pointCount}`,
    );
  }

  const segmentCount = closed ? pointCount : pointCount - 1;
  if (out.length < segmentCount * SEGMENT_STRIDE) {
    throw new RangeError(
      `writeSegments: out must be at least ${segmentCount * SEGMENT_STRIDE} long, got ${out.length}`,
    );
  }

  for (let i = 0; i < segmentCount; i++) {
    const outOffset = i * SEGMENT_STRIDE;
    const pointStartOffset = i * 3;

    const next = (i + 1) % pointCount;
    const pointEndOffset = next * 3;

    out[outOffset] = points[pointStartOffset];
    out[outOffset + 1] = points[pointStartOffset + 1];
    out[outOffset + 2] = points[pointStartOffset + 2];
    out[outOffset + 3] = points[pointEndOffset];
    out[outOffset + 4] = points[pointEndOffset + 1];
    out[outOffset + 5] = points[pointEndOffset + 2];
  }

  return segmentCount;
};
