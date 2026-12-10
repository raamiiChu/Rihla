"use client";

import dynamic from "next/dynamic";
import type { RefObject } from "react";
import { SceneLoading } from "@/app/lab/_components";

const Scene = dynamic(() => import("./Scene/Scene"), {
  ssr: false,
  loading: SceneLoading,
});

type SceneLoaderProps = {
  crossfadeRef: RefObject<number>;
  driftLinked: boolean;
};

const SceneLoader = (props: SceneLoaderProps) => {
  return <Scene {...props} />;
};

export default SceneLoader;
