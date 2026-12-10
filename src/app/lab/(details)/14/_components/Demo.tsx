"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { LAND_SOURCES, type LandSource } from "../_data/globe";
import SceneLoader from "./SceneLoader";

type DemoLabels = Record<LandSource, string> & { occluder: string };

type DemoProps = {
  labels: DemoLabels;
};

/** Holds the land source and the occluder toggle; the scene never sees the locale. */
const Demo = ({ labels }: DemoProps) => {
  const [landSource, setLandSource] = useState<LandSource>("land");
  const [showOccluder, setShowOccluder] = useState(true);

  return (
    // OrbitControls handles the wheel itself.
    <div className="relative h-full" data-lenis-prevent="true">
      <div className="absolute inset-x-4 top-4 z-10 flex flex-wrap gap-2">
        {LAND_SOURCES.map((source) => (
          <Button
            key={source}
            variant={landSource === source ? "default" : "outline"}
            aria-pressed={landSource === source}
            onClick={() => setLandSource(source)}
          >
            {labels[source]}
          </Button>
        ))}
        <Toggle
          variant="outline"
          defaultPressed={showOccluder}
          onPressedChange={() => setShowOccluder((prev) => !prev)}
        >
          {labels.occluder}
        </Toggle>
      </div>

      <SceneLoader landSource={landSource} showOccluder={showOccluder} />
    </div>
  );
};

export type { DemoLabels };
export default Demo;
