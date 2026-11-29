"use client";

import dynamic from "next/dynamic";
import { SceneLoading } from "@/app/lab/_components";

const Scene = dynamic(() => import("./Scene/Scene"), {
  ssr: false,
  loading: SceneLoading,
});

type SceneLoaderProps = {
  rebuildEveryFrame: boolean;
};

const SceneLoader = ({ rebuildEveryFrame }: SceneLoaderProps) => {
  return <Scene rebuildEveryFrame={rebuildEveryFrame} />;
};

export default SceneLoader;
