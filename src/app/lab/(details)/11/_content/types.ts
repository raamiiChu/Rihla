import type { ReactNode } from "react";
import type {
  Concept,
  Pitfall,
  Step,
  Verification,
} from "@/app/lab/_components";
import type { DemoLabels } from "../_components";
import type { BlendMode, MaterialProperty } from "./tables";

/** Everything unit 11 says, in one locale. Each locale file must fill all of it. */
type Unit11Content = {
  intro: ReactNode;
  demoCaption: ReactNode;
  /** Plain strings: they are passed to a client component as props. */
  demoLabels: DemoLabels;
  steps: Step[];
  /** The material settings; the property names and values live in tables.tsx. */
  materialTable: {
    title: string;
    intro: ReactNode;
    caption: string;
    columns: { property: string; value: string; role: string; reason: string };
    rows: Record<MaterialProperty, { role: ReactNode; reason: ReactNode }>;
    /** Defines the terms the table uses, shown below it. */
    terms: Concept[];
  };
  /** Normal, additive and max compared; the settings and formulas live in tables.tsx. */
  blendTable: {
    title: string;
    intro: ReactNode;
    caption: string;
    columns: {
      mode: string;
      formula: string;
      black: string;
      overlap: string;
      fade: string;
    };
    rows: Record<
      BlendMode,
      { black: ReactNode; overlap: ReactNode; fade: ReactNode }
    >;
  };
  concepts: Concept[];
  pitfalls: Pitfall[];
  verifications: Verification[];
};

export type { Unit11Content };
