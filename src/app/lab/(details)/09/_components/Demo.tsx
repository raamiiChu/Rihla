"use client";

import { useState } from "react";
import { Toggle } from "@/components/ui/toggle";
import SceneLoader from "./SceneLoader";

type DemoLabels = {
  /** The deliberately wrong version, for comparing memory profiles. */
  rebuildEveryFrame: string;
};

type DemoProps = {
  labels: DemoLabels;
};

/**
 * Holds the one switch. The label comes in as a prop, so the scene below
 * never depends on the locale.
 */
const Demo = ({ labels }: DemoProps) => {
  const [rebuildEveryFrame, setRebuildEveryFrame] = useState(false);

  return (
    <div className="relative h-full">
      <div className="absolute inset-x-4 top-4 z-10 flex flex-wrap items-center gap-4">
        <Toggle
          variant="outline"
          pressed={rebuildEveryFrame}
          onPressedChange={setRebuildEveryFrame}
        >
          {labels.rebuildEveryFrame}
        </Toggle>
      </div>

      <SceneLoader rebuildEveryFrame={rebuildEveryFrame} />
    </div>
  );
};

export type { DemoLabels };
export default Demo;
