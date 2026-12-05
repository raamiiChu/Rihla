/** A slider's range and where it starts. */
export type Range = { min: number; max: number; initial: number };

/** Multiplies the lines' colour; above 1 is what Bloom picks out. */
export const BRIGHTNESS: Range = { min: 1, max: 4, initial: 1 };

/** The library's own defaults as the starting points. */
export const THRESHOLD: Range = { min: 0, max: 2, initial: 1 };
export const INTENSITY: Range = { min: 0, max: 3, initial: 1 };
export const RADIUS: Range = { min: 0, max: 1, initial: 0.85 };

/**
 * postprocessing's `ToneMappingMode` values (not importable under pnpm).
 * `none` leaves `<ToneMapping>` out.
 */
export const TONE_MAPPING_MODES = { none: null, agx: 7, neutral: 8 } as const;
export type ToneMappingChoice = keyof typeof TONE_MAPPING_MODES;

/** Shown as is in every locale: they are the modes' names. */
export const TONE_MAPPING_LABELS: Record<ToneMappingChoice, string> = {
  none: "None",
  agx: "AgX",
  neutral: "Neutral",
};
