"use client";

import dynamic from "next/dynamic";
import type { RefObject } from "react";
import { SceneLoading } from "@/app/lab/_components";

const Scene = dynamic(() => import("./Scene/Scene"), {
  ssr: false,
  loading: SceneLoading,
});

type SceneLoaderProps = {
  brightnessRef: RefObject<number>;
  thresholdRef: RefObject<number>;
  intensityRef: RefObject<number>;
  radiusRef: RefObject<number>;
  bloomEnabled: boolean;
  toneMapped: boolean;
};

const SceneLoader = (props: SceneLoaderProps) => {
  return <Scene {...props} />;
};

export default SceneLoader;
