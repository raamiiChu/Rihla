"use client";

import { Canvas } from "@react-three/fiber";
import { ScrollDriverHandoff } from "@/components";

import Effects from "./Effects";
import RailCamera from "./RailCamera";
import StationBackground from "./StationBackground";
import VisibleLine from "./VisibleLine";

const Scene = () => {
  return (
    <Canvas>
      <ScrollDriverHandoff />
      <StationBackground />

      <VisibleLine />
      <RailCamera />

      <Effects />
    </Canvas>
  );
};

export default Scene;
