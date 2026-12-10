import type { CSSProperties } from "react";
import { STOPS } from "@/data/stops";
import type { StationId } from "@/data/timeline";

/**
 * A station's palette as the CSS variables behind the `station-line` and
 * `station-background` colours and `text-halo`. Set it on the element whose
 * descendants belong to that station.
 */
export const getStationStyle = (id: StationId): CSSProperties => {
  const { background, line } = STOPS[id].palette;

  return {
    "--station-background": background,
    "--station-line": line,
  } as CSSProperties;
};
