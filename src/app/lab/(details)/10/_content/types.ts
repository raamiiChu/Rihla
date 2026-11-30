import type { ReactNode } from "react";
import type {
  Concept,
  Pitfall,
  Step,
  Verification,
} from "@/app/lab/_components";
import type { DemoLabels } from "../_components";
import type { Stage } from "../_components/Pipeline";
import type { ContourPart } from "./tables";

/** Everything unit 10 says, in one locale. Each locale file must fill all of it. */
type Unit10Content = {
  intro: ReactNode;
  demoCaption: ReactNode;
  /** Plain strings: they are passed to a client component as props. */
  demoLabels: DemoLabels;
  steps: Step[];
  /** The build script's stages from text to JSON, in the order they run. */
  pipeline: {
    title: string;
    intro: ReactNode;
    stages: Stage[];
  };
  /** Every contour of دهلي after sampling and sorting; the numbers live in tables.tsx. */
  contourTable: {
    title: string;
    intro: ReactNode;
    caption: string;
    columns: { order: string; part: string; points: string };
    parts: Record<ContourPart, string>;
    observation: Concept;
  };
  concepts: Concept[];
  pitfalls: Pitfall[];
  verifications: Verification[];
};

export type { Unit10Content };
