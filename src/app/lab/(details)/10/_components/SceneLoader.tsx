"use client";

import dynamic from "next/dynamic";
import type { RefObject } from "react";
import { SceneLoading } from "@/app/lab/_components";
import type { PointCount } from "../_data/counts";
import type { GlyphKey } from "../_data/glyphs";

const Scene = dynamic(() => import("./Scene/Scene"), {
  ssr: false,
  loading: SceneLoading,
});

type SceneLoaderProps = {
  glyph: GlyphKey;
  pointCount: PointCount;
  morphProgressRef: RefObject<number>;
};

const SceneLoader = (props: SceneLoaderProps) => {
  return <Scene {...props} />;
};

export default SceneLoader;
