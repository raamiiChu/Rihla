"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { getStats } from "@/lib/scroll/driver";
import SceneLoader from "./SceneLoader";

type DemoLabels = {
  reducedMotion: string;
  on: string;
  off: string;
  driver: string;
  fallback: string;
  r3f: string;
  duplicates: string;
};

type DemoProps = {
  labels: DemoLabels;
};

/**
 * Shown as in unit 3: the counters live outside React, so every frame writes
 * them straight into the elements and nothing re-renders. Only the setting
 * itself comes from a hook.
 */
const Readout = ({ labels }: DemoProps) => {
  const reducedMotion = usePrefersReducedMotion();
  const driverRef = useRef<HTMLElement>(null);
  const fallbackCountRef = useRef<HTMLElement>(null);
  const r3fCountRef = useRef<HTMLElement>(null);
  const duplicatesRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let rafId: number;
    const loop = () => {
      const { driver, counts, duplicates } = getStats();

      const driverElement = driverRef.current;
      if (driverElement) {
        driverElement.textContent = driver;
        driverElement.dataset.driver = driver;
      }

      if (fallbackCountRef.current) {
        fallbackCountRef.current.textContent = counts.fallback.toString();
      }

      if (r3fCountRef.current) {
        r3fCountRef.current.textContent = counts.r3f.toString();
      }

      const duplicatesElement = duplicatesRef.current;
      if (duplicatesElement) {
        duplicatesElement.textContent = duplicates.toString();
        duplicatesElement.dataset.alert = String(duplicates > 0);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-lg border border-border bg-background/70 px-4 py-3 backdrop-blur-sm sm:grid-cols-5">
      <div className="space-y-1">
        <dt className="text-xs text-muted-foreground">
          {labels.reducedMotion}
        </dt>
        <dd
          data-on={reducedMotion}
          className="text-muted-foreground data-[on=true]:text-primary"
        >
          {reducedMotion ? labels.on : labels.off}
        </dd>
      </div>
      <div className="space-y-1">
        <dt className="text-xs text-muted-foreground">{labels.driver}</dt>
        <dd
          ref={driverRef}
          className="text-muted-foreground data-[driver=fallback]:text-foreground data-[driver=r3f]:text-primary"
        >
          —
        </dd>
      </div>
      <div className="space-y-1">
        <dt className="text-xs text-muted-foreground">{labels.fallback}</dt>
        <dd ref={fallbackCountRef} className="tabular-nums">
          0
        </dd>
      </div>
      <div className="space-y-1">
        <dt className="text-xs text-muted-foreground">{labels.r3f}</dt>
        <dd ref={r3fCountRef} className="tabular-nums">
          0
        </dd>
      </div>
      <div className="space-y-1">
        <dt className="text-xs text-muted-foreground">{labels.duplicates}</dt>
        <dd
          ref={duplicatesRef}
          className="tabular-nums data-[alert=true]:text-destructive"
        >
          0
        </dd>
      </div>
    </dl>
  );
};

const Demo = ({ labels }: DemoProps) => {
  return (
    <div className="relative h-full">
      <SceneLoader />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4">
        <Readout labels={labels} />
      </div>
    </div>
  );
};

export type { DemoLabels };
export default Demo;
