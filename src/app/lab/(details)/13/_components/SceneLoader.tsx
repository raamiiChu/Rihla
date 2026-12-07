"use client";

import dynamic from "next/dynamic";
import { SceneLoading } from "@/app/lab/_components";
import type { WidthMode } from "../_data/widths";

const Scene = dynamic(() => import("./Scene/Scene"), {
  ssr: false,
  loading: SceneLoading,
});

type SceneLoaderProps = {
  widthMode: WidthMode;
  onWarmedUp: () => void;
};

const SceneLoader = (props: SceneLoaderProps) => {
  return <Scene {...props} />;
};

export default SceneLoader;
