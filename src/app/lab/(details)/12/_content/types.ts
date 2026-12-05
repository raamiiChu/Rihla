import type { ReactNode } from "react";
import type {
  Concept,
  Pitfall,
  Step,
  Verification,
} from "@/app/lab/_components";
import type { DemoLabels } from "../_components";
import type {
  ApiKey,
  OverlapKey,
  ToneCaseKey,
  ToneMappingMode,
} from "./tables";

/** Everything unit 12 says, in one locale. Each locale file must fill all of it. */
type Unit12Content = {
  intro: ReactNode;
  demoCaption: ReactNode;
  /** Plain strings: they are passed to a client component as props. */
  demoLabels: DemoLabels;
  steps: Step[];
  /** What each new API does; the names and defaults live in tables.tsx. */
  apiTable: {
    title: string;
    intro: ReactNode;
    caption: string;
    columns: { api: string; role: string; fallback: string };
    rows: Record<ApiKey, ReactNode>;
  };
  /** Tone mapping: the curves three offers, and when three applies one. */
  toneMapping: {
    title: string;
    intro: ReactNode;
    caption: string;
    columns: { constant: string; character: string };
    rows: Record<ToneMappingMode, ReactNode>;
    terms: Concept[];
    /** What switching the material's toneMapped does, measured. */
    cases: {
      intro: ReactNode;
      caption: string;
      columns: { screen: string; renderer: string; result: string };
      rows: Record<ToneCaseKey, ReactNode>;
    };
  };
  /** Where the two lines cross; the numbers live in tables.tsx. */
  overlap: {
    title: string;
    intro: ReactNode;
    caption: string;
    columns: { line: string; luminance: string; multiplier: string };
    rows: Record<OverlapKey, ReactNode>;
    terms: Concept[];
  };
  concepts: Concept[];
  pitfalls: Pitfall[];
  verifications: Verification[];
};

export type { Unit12Content };
