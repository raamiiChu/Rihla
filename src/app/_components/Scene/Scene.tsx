"use client";

import { Canvas } from "@react-three/fiber";
import { ScrollDriverHandoff } from "@/components";

import Effects from "./Effects";
import FlowHead from "./FlowHead";
import Globe from "./Globe";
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

      <Globe />
      <FlowHead />

      <Effects />
    </Canvas>
  );
};

export default Scene;
