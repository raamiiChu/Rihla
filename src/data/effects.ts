/**
 * Bloom's settings, spread into `<Bloom>`, so they can be tuned in one
 * place. All are postprocessing 6.39's defaults except `radius` (default 0.85).
 *
 * How bright the line itself is lives in `line.ts` (`LINE_BRIGHTNESS`):
 * raising that grows the glow too, and whitens the core.
 */
export const BLOOM = {
  /** How strong the glow is. */
  intensity: 1,
  /**
   * The Rec. 709 luminance (linear) a pixel must pass to glow. Kept near 1,
   * so only the line, drawn above 1, glows; not the background or the text.
   */
  luminanceThreshold: 1,
  /** How soft the edge of the threshold is. */
  luminanceSmoothing: 0.03,
  /** How far the glow spreads, 0–1. Mipmap blur only. */
  radius: 0.65,
  /** Mip levels: more reach further. Mipmap blur only. */
  levels: 8,
} as const;
