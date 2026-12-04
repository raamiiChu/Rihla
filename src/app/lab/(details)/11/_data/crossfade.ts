/**
 * Where the crossfade hands over, as a fraction of the slider: the points
 * finish fading in here, and the line starts fading out. Shared, because the
 * two must agree: under max blending, a moment where neither is fully lit is
 * a moment the word dims.
 */
export const CROSSFADE_HANDOFF = 0.5;
