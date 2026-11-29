import type { ReactNode } from "react";
import type {
  Concept,
  Pitfall,
  Step,
  Verification,
} from "@/app/lab/_components";
import type { DemoLabels } from "../_components";
import type { InterleavedDiagramLabels } from "../_components/InterleavedDiagram";
import type { MetricId } from "./tables";

/** Everything unit 09 says, in one locale. Each locale file must fill all of it. */
type Unit09Content = {
  intro: ReactNode;
  demoCaption: ReactNode;
  /** Plain strings: they are passed to a client component as props. */
  demoLabels: DemoLabels;
  steps: Step[];
  /** How instanceStart and instanceEnd share one buffer, in its own section. */
  interleaved: {
    title: string;
    intro: ReactNode;
    diagramLabels: InterleavedDiagramLabels;
    points: Concept[];
  };
  /** The two memory profiles side by side; the numbers live in tables.tsx. */
  measurements: {
    title: string;
    intro: ReactNode;
    /** What GC is, shown before the table so its terms are known. */
    background: Concept[];
    caption: string;
    columns: { metric: string; writeBuffer: string; rebuildEveryFrame: string };
    metrics: Record<MetricId, string>;
    points: Concept[];
  };
  concepts: Concept[];
  pitfalls: Pitfall[];
  verifications: Verification[];
};

export type { Unit09Content };
