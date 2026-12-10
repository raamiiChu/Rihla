import type { ArcRange } from "@/lib/morph/prepare";
import { getAccumulatedLengths } from "@/lib/morph/resample";

export type SegmentDimmingOptions = {
  /** Whether the line has the closing segment from the last point to the first. */
  closed: boolean;
  /** In order, as `PreparedShape.jumps`. */
  jumps: readonly ArcRange[];
  /** The factor for a jump, 0–1. */
  jumpDimming: number;
  /**
   * Faded out along its length: 1 at its start, 0 at its end, eased with
   * smoothstep. For a station's lead-in, its end where it meets the shape.
   */
  fadeOut?: ArcRange;
  /**
   * A stretch drawn at `factor` (0–1) of full brightness. For a station's
   * lead-in, so it stays under Bloom's threshold while the shape glows.
   */
  dimmed?: { range: ArcRange; factor: number };
};

/** Whether `fraction` lies within `range`, ends included. */
const isWithin = (fraction: number, { start, end }: ArcRange) =>
  fraction >= start && fraction <= end;

const smoothstep = (x: number) => {
  const clamped = Math.min(Math.max(x, 0), 1);
  return clamped * clamped * (3 - 2 * clamped);
};

/**
 * Each segment's brightness factor for a shape: `jumpDimming` for the
 * segments that make up its jumps (between a star's layers, between a word's
 * contours), `dimmed.factor` along `dimmed.range`, a ramp down along
 * `fadeOut`, 1 for the rest; where they overlap they multiply. Called once at load per
 * shape.
 *
 * Goes by each segment's midpoint as an arc fraction of the whole line,
 * measured from `points`: a lead-in and its shape are spaced differently, so
 * an index does not say how far along the line a segment is. A segment counts
 * as part of a jump when its midpoint falls inside one, ends included.
 *
 * @param points `[x0, y0, z0, ...]`, at least 2 points and some length.
 * @returns One factor per segment: n − 1 open, n closed, in the order
 * `writeSegments` writes them.
 * @throws {RangeError} When `points` has fewer than 2 points or no length, or
 * `jumpDimming` or `dimmed.factor` is outside 0–1.
 */
export const getSegmentDimming = (
  points: Float32Array,
  { closed, jumps, jumpDimming, fadeOut, dimmed }: SegmentDimmingOptions,
): Float32Array => {
  const pointCount = points.length / 3;
  if (!Number.isInteger(pointCount) || pointCount < 2) {
    throw new RangeError(
      `getSegmentDimming: points must hold at least 2 whole points, got ${points.length} floats`,
    );
  }

  if (!(jumpDimming >= 0 && jumpDimming <= 1)) {
    throw new RangeError(
      `getSegmentDimming: jumpDimming must be between 0 and 1, got ${jumpDimming}`,
    );
  }

  if (dimmed && !(dimmed.factor >= 0 && dimmed.factor <= 1)) {
    throw new RangeError(
      `getSegmentDimming: dimmed.factor must be between 0 and 1, got ${dimmed.factor}`,
    );
  }

  const lengths = getAccumulatedLengths(points, { closed });
  const segmentCount = lengths.length - 1;
  const totalLength = lengths[segmentCount];
  if (totalLength === 0) {
    throw new RangeError("getSegmentDimming: points must have some length");
  }

  const factors = new Float32Array(segmentCount);

  for (let i = 0; i < segmentCount; i++) {
    const midpoint = (lengths[i] + lengths[i + 1]) / 2 / totalLength;
    const inJump = jumps.some((jump) => isWithin(midpoint, jump));

    let factor = inJump ? jumpDimming : 1;
    if (dimmed && isWithin(midpoint, dimmed.range)) {
      factor *= dimmed.factor;
    }
    // An empty fade would divide 0 by 0.
    if (fadeOut && fadeOut.end > fadeOut.start && isWithin(midpoint, fadeOut)) {
      factor *=
        1 -
        smoothstep((midpoint - fadeOut.start) / (fadeOut.end - fadeOut.start));
    }
    factors[i] = factor;
  }

  return factors;
};
