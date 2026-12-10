"use client";

import dynamic from "next/dynamic";
import { SceneLoading } from "@/app/lab/_components";
import type { LandSource } from "../_data/globe";

const Scene = dynamic(() => import("./Scene/Scene"), {
  ssr: false,
  loading: SceneLoading,
});

type SceneLoaderProps = {
  landSource: LandSource;
  showOccluder: boolean;
};

const SceneLoader = (props: SceneLoaderProps) => {
  return <Scene {...props} />;
};

export default SceneLoader;
