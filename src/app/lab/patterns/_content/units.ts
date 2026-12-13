import type { PatternId } from "./types";

/**
 * The lab units where each pattern was practised or first worked out, by unit
 * id. Shared by both locales. Left empty when no unit covers it.
 */
export const PATTERN_UNITS: Record<PatternId, string[]> = {
  pipeline: ["07", "08", "10"],
  "canonical-format": ["08", "10", "14"],
  "factory-closure": [],
  "functional-core": ["04", "05", "10", "14"],
  "single-source": ["05", "15", "16"],
  "illegal-states": ["06"],
  "out-parameter": ["04", "09", "15", "16"],
  "lookup-table": ["04"],
  "derived-selector": ["02", "06"],
  "external-subscription": ["16"],
};
