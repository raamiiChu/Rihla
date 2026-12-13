import { useCallback, useRef } from "react";
import {
  STATION_DWELLS,
  STATION_RANGES,
  STATION_REDUCED_DWELLS,
  STATION_REDUCED_RANGES,
} from "@/data/timeline";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { getLineTransition, type LineTransition } from "@/lib/timeline/line";

/**
 * A function that works out the line's transition at a progress, for
 * `useFrame`: the full one, or with reduced motion the one that never flies
 * or morphs. The function never changes, so a change of the setting
 * re-renders nothing that holds it; it reads the setting from a ref.
 */
export const useLineTransition = () => {
  const reducedMotion = useRef(false);
  reducedMotion.current = usePrefersReducedMotion();

  return useCallback((progress: number, out: LineTransition) => {
    return reducedMotion.current
      ? getLineTransition(
          progress,
          STATION_REDUCED_RANGES,
          STATION_REDUCED_DWELLS,
          out,
        )
      : getLineTransition(progress, STATION_RANGES, STATION_DWELLS, out);
  }, []);
};
