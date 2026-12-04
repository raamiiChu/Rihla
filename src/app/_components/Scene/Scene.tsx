"use client";

import { Canvas } from "@react-three/fiber";
import { ScrollDriverHandoff } from "@/components";

import PlacementGuides from "./PlacementGuides";
import RailCamera from "./RailCamera";
import RailLine from "./RailLine";
import StationBackground from "./StationBackground";

const Scene = () => {
  return (
    <Canvas>
      <ScrollDriverHandoff />
      <StationBackground />

      <RailLine />
      {/* TEMPORARY: for tuning SHAPE_PLACEMENT. */}
      <PlacementGuides />
      <RailCamera />
    </Canvas>
  );
};

export default Scene;
