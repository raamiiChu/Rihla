import type { ArcRange } from "@/lib/morph/prepare";

/**
 * Each segment's brightness factor for a shape: `dimmed` for the segments
 * that make up its jumps (between a star's layers, between a word's
 * contours), 1 for the rest. Called once at load per shape.
 *
 * Assumes evenly spaced points, as `resample` leaves them: point i sits at
 * arc fraction i / (n − 1) open, i / n closed. A segment counts as part of a
 * jump when its midpoint falls inside one, ends included; a segment that
 * straddles a jump's edge goes with whichever side holds more of it.
 *
 * @param jumps In order, as `PreparedShape.jumps`.
 * @param pointCount n, at least 2.
 * @param closed Whether the line has the closing segment from the last
 * point to the first.
 * @param dimmed The factor for a jump, 0–1.
 * @returns One factor per segment: n − 1 open, n closed, in the order
 * `writeSegments` writes them.
 * @throws {RangeError} When `pointCount` is not an integer of at least 2, or
 * `dimmed` is outside 0–1.
 */
export const getSegmentDimming = (
  jumps: readonly ArcRange[],
  pointCount: number,
  closed: boolean,
  dimmed: number,
): Float32Array => {
  if (!Number.isInteger(pointCount) || pointCount < 2) {
    throw new RangeError(
      `getSegmentDimming: pointCount must be an integer of at least 2, got ${pointCount}`,
    );
  }

  if (!(dimmed >= 0 && dimmed <= 1)) {
    throw new RangeError(
      `getSegmentDimming: dimmed must be between 0 and 1, got ${dimmed}`,
    );
  }

  const segmentCount = closed ? pointCount : pointCount - 1;
  const factors = new Float32Array(segmentCount);

  for (let i = 0; i < segmentCount; i++) {
    const midpoint = (i + 0.5) / segmentCount;
    const inJump = jumps.some(
      ({ start, end }) => midpoint >= start && midpoint <= end,
    );

    factors[i] = inJump ? dimmed : 1;
  }

  return factors;
};
