import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { GLOBE_FACING } from "@/data/globe";
import { STATION_GLOBE_PLACEMENTS } from "@/data/placements";
import { STATION_WEIGHTS } from "@/data/timeline";
import { useScrollStore } from "@/stores/scroll";
import GlobeGlow from "./GlobeGlow";
import GlobeMarker from "./GlobeMarker";
import GlobeOccluder from "./GlobeOccluder";
import GlobePoints from "./GlobePoints";

/** Whether `id` is a station whose dwell shows the globe. */
const hasGlobe = (id: string): id is keyof typeof GLOBE_FACING =>
  id in GLOBE_FACING;

/**
 * The globe, a unit sphere put where the current station's camera will hold
 * still. The prologue's and the finale's cameras face different ways, so one
 * group moves between the two spots. It moves when `stationIndex` changes, at
 * the start of a flight, when the globe is long gone from the screen.
 */
const Globe = () => {
  const groupRef = useRef<Group>(null);

  useFrame(() => {
    const group = groupRef.current;
    const id = STATION_WEIGHTS[useScrollStore.getState().stationIndex].id;

    if (!group || !hasGlobe(id)) {
      return;
    }

    const { position, quaternion, scale } = STATION_GLOBE_PLACEMENTS[id];
    group.position.copy(position);
    group.quaternion.copy(quaternion);
    group.scale.setScalar(scale);
  });

  return (
    <group ref={groupRef}>
      <GlobeGlow />
      <GlobePoints />
      <GlobeOccluder />
      <GlobeMarker id="tangier" />
      <GlobeMarker id="fez" />
    </group>
  );
};

export default Globe;
