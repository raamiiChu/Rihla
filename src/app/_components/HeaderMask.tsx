"use client";

import { STATION_WEIGHTS } from "@/data/timeline";
import { useScrollStore } from "@/stores/scroll";
import { getStationStyle } from "../_utils/stationStyle";

/**
 * Dims the 3D behind the header, in the current station's background, so the
 * title and the language switch do not tangle with the globe on a phone.
 * Follows `stationIndex`, like the station rail. No blur: it would redraw
 * every frame.
 */
const HeaderMask = () => {
  const stationIndex = useScrollStore((state) => state.stationIndex);

  return (
    <div
      aria-hidden
      style={getStationStyle(STATION_WEIGHTS[stationIndex].id)}
      className="pointer-events-none fixed inset-x-0 top-0 z-10 h-36 bg-linear-to-b from-station-background/80 from-50% to-transparent"
    />
  );
};

export default HeaderMask;
