import type { HexColor } from "./stops";

/**
 * The sky behind everything, after the design draft: 180 stars scattered once
 * over the screen with a fixed seed, `minSize`–`maxSize` pixels across.
 */
export const STAR_FIELD = {
  count: 500,
  seed: 7,
  minSize: 0.5,
  maxSize: 2.5,
} as const;

/**
 * The colour ramp a star's tint picks from, in order, all pale: warm gold,
 * rose, cool blue, mint. A tint between two stops is a mix of them. Each star
 * takes one point of it, scaled by its brightness.
 */
export const STAR_TINTS: readonly HexColor[] = [
  "#ffd9a8",
  "#ffc2d1",
  "#a9c8ff",
  "#b8f0e0",
];

/**
 * How bright a star is at its dimmest and at its brightest, against 1 for full
 * colour. Kept well under Bloom's threshold (the luminance, not this): the
 * draft's flat star is about 0.22. A first guess, to tune by eye.
 */
export const STAR_BRIGHTNESS = { min: 0.12, max: 0.7 } as const;
