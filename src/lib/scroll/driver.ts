import type Lenis from "lenis";
import type { ScrollToOptions } from "lenis";

export type Driver = "fallback" | "r3f" | "none";
type Source = Exclude<Driver, "none">;
type AddEffect = (callback: (timestamp: number) => void) => () => void;

let lenis: Lenis | null = null;
// Native scrolling (reduced motion): no Lenis and no driver, the browser
// scrolls by itself.
let isNative = false;
// Set once a Canvas has handed over, so a rebuilt Lenis goes back to R3F
// instead of staying on the fallback loop. Cleared when that Canvas goes away.
let handoff: AddEffect | null = null;
let fallbackId: number | null = null;
let removeEffect: (() => void) | null = null;
let previousTimestamp: number | null = null;

let counts: Record<Source, number> = { fallback: 0, r3f: 0 };
let duplicates = 0;

export const getDriver = (): Driver => {
  if (fallbackId !== null) {
    return "fallback";
  }

  if (removeEffect !== null) {
    return "r3f";
  }

  return "none";
};

const tick = (timestamp: number, source: Source) => {
  if (lenis === null) {
    return;
  }

  if (previousTimestamp === timestamp) {
    duplicates += 1;
  }

  lenis.raf(timestamp);
  counts[source] += 1;
  previousTimestamp = timestamp;
};

const stop = () => {
  if (fallbackId !== null) {
    cancelAnimationFrame(fallbackId);
    fallbackId = null;
  }

  if (removeEffect !== null) {
    removeEffect();
    removeEffect = null;
  }
};

export const driveWithFallback = () => {
  if (lenis === null) {
    return;
  }

  if (getDriver() === "fallback") {
    return;
  }

  stop();

  const loop = (timestamp: number) => {
    tick(timestamp, "fallback");
    fallbackId = requestAnimationFrame(loop);
  };
  fallbackId = requestAnimationFrame(loop);
};

export const driveWithR3f = (addEffect: AddEffect) => {
  // Remembered even without a Lenis yet, so attachLenis can pick it up.
  handoff = addEffect;

  if (lenis === null) {
    return;
  }

  if (getDriver() === "r3f") {
    return;
  }

  stop();

  removeEffect = addEffect((timestamp) => tick(timestamp, "r3f"));
};

/** The Canvas is going away: forget its handoff and fall back. */
export const releaseR3f = () => {
  handoff = null;
  driveWithFallback();
};

export const attachLenis = (instance: Lenis) => {
  lenis = instance;
  isNative = false;
  previousTimestamp = null;
  counts = { fallback: 0, r3f: 0 };
  duplicates = 0;

  if (handoff !== null) {
    driveWithR3f(handoff);
  } else {
    driveWithFallback();
  }
};

export const detachLenis = () => {
  stop();
  lenis = null;
  isNative = false;
};

/** No Lenis, no driver: the page scrolls natively and nobody calls `raf`. */
export const attachNativeScroll = () => {
  stop();
  lenis = null;
  isNative = true;
};

export const getStats = () => {
  return {
    driver: getDriver(),
    // A copy, so callers cannot mutate the module's counters.
    counts: { ...counts },
    duplicates,
  };
};

type ScrollToProgressOptions = Pick<
  ScrollToOptions,
  "immediate" | "duration" | "onComplete"
>;

// Pixel snapping can land a jump just short of its target (a landing, or
// `flightEnd`); leaning 1 px forward, into the dwell, outweighs any snapping.
const DWELL_SIDE_BIAS_PX = 1;

export const scrollToProgress = (
  progress: number,
  options?: ScrollToProgressOptions,
) => {
  // Native scrolling jumps at once: `duration` and `onComplete` do not apply.
  if (isNative) {
    const limit = document.documentElement.scrollHeight - window.innerHeight;
    const top = progress > 0 ? progress * limit + DWELL_SIDE_BIAS_PX : 0;
    window.scrollTo({ top: Math.min(top, limit), behavior: "instant" });
    return;
  }

  if (lenis === null) {
    return;
  }

  const target = progress > 0 ? progress * lenis.limit + DWELL_SIDE_BIAS_PX : 0;
  lenis.scrollTo(Math.min(target, lenis.limit), options);
};
