import type { ReactNode } from "react";

/** Where a pattern shows up: a file or function, and what it does there. */
export type PatternUse = { where: string; body: ReactNode };

export type Pattern = {
  /** The page anchor; shared by both locales, so `related` can point at it. */
  id: PatternId;
  name: string;
  /** The idea in plain words, with an everyday analogy. */
  eli5: ReactNode;
  /** How it works here, and what goes wrong without it. */
  details: ReactNode;
  inProject: PatternUse[];
  related: PatternId[];
};

export type PatternId =
  | "pipeline"
  | "canonical-format"
  | "factory-closure"
  | "functional-core"
  | "single-source"
  | "illegal-states"
  | "out-parameter"
  | "lookup-table"
  | "derived-selector"
  | "external-subscription";

export type PatternsContent = {
  title: string;
  intro: ReactNode;
  contentsLabel: string;
  labels: {
    eli5: string;
    details: string;
    inProject: string;
    labUnits: string;
    related: string;
  };
  patterns: Pattern[];
};
