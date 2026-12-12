/** One loop of the flow: how long it takes, how long it rests and how long its tail is. */
export type FlowTiming = {
  /** Seconds for the head to run the whole route and the tail to follow it out. */
  duration: number;
  /** Seconds of rest between two runs. */
  gap: number;
  /** The tail's length as a share of the route's arc length. */
  length: number;
};

/**
 * Where the flow's head is at `time`, as a share of the route's arc length:
 * 0 at the start, `1 + length` when the tail has left the end, so the tail
 * runs out of the route whole. `null` during the rest between two runs.
 * Loops on its own from `time`, which is why it never needs a start.
 *
 * @throws {RangeError} For a `duration` that is not positive, a negative
 * `gap` or a `length` that is not positive.
 */
export const getFlowHead = (
  time: number,
  { duration, gap, length }: FlowTiming,
): number | null => {
  if (!(duration > 0 && gap >= 0 && length > 0)) {
    throw new RangeError(
      `getFlowHead: need duration > 0, gap >= 0 and length > 0, got ${duration}, ${gap} and ${length}`,
    );
  }

  const phase = ((time % (duration + gap)) + duration + gap) % (duration + gap);
  if (phase >= duration) {
    return null;
  }

  return (phase / duration) * (1 + length);
};

/**
 * How far along the flow a point of the route is: 0 at the tail's end, 1 at
 * the head, and 0 outside the tail. `position` is the point's share of the
 * route's arc length.
 */
export const getFlowWeight = (
  position: number,
  head: number,
  length: number,
): number => {
  const along = (position - (head - length)) / length;

  return along > 0 && along <= 1 ? along : 0;
};
