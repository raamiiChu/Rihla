"use client";

import { Canvas } from "@react-three/fiber";
import { ScrollDriverHandoff } from "@/components";

import Effects from "./Effects";
import FlowHead from "./FlowHead";
import Globe from "./Globe";
import GlobePoints from "./GlobePoints";
import RailCamera from "./RailCamera";
import ShapeDots from "./ShapeDots";
import StarField from "./StarField";
import StationBackground from "./StationBackground";
import VisibleLine from "./VisibleLine";

const Scene = () => {
  return (
    <Canvas>
      <ScrollDriverHandoff />
      <StationBackground />
      <StarField />

      <VisibleLine />
      <ShapeDots id="maldives" />
      <RailCamera />

      <Globe />
      <GlobePoints />
      <FlowHead />

      <Effects />
    </Canvas>
  );
};

export default Scene;
