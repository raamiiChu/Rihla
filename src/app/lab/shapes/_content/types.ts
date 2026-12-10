import type { ReactNode } from "react";

/** The page anchor of each shape; shared by both locales. */
export type ShapeId =
  | "spiral"
  | "sine-waves"
  | "function-graph"
  | "layered-star"
  | "bezier"
  | "circle"
  | "parts";

export type ShapeParam = { name: string; body: ReactNode };

export type ShapeEntry = {
  id: ShapeId;
  name: string;
  /** Which station it is for, and why this shape. */
  station: ReactNode;
  /** The idea in plain words, with an everyday analogy. */
  eli5: ReactNode;
  /** The maths: where the formulas come from. */
  details: ReactNode;
  params: ShapeParam[];
};

/** Plain strings only: these cross into the client previews as props. */
export type PreviewStrings = {
  spiral: { figure: string };
  sineWaves: {
    figure: string;
    wavesLabel: string;
    dunesLabel: string;
    componentLabel: string;
  };
  layeredStar: { figure: string; layerLabel: string };
  bezier: { figure: string; hint: string };
};

export type ShapesContent = {
  title: string;
  intro: ReactNode;
  contentsLabel: string;
  /** How a function becomes points: common to every shape. */
  basics: { title: string; eli5: ReactNode; details: ReactNode };
  labels: {
    eli5: string;
    station: string;
    details: string;
    params: string;
    preview: string;
  };
  shapes: ShapeEntry[];
  preview: PreviewStrings;
};
