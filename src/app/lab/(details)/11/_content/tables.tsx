import type { ReactNode } from "react";
import { Code, type Column } from "@/app/lab/_components";
import type { Unit11Content } from "./types";

/** The material settings the line and the points share. */
type MaterialProperty =
  | "blending"
  | "blendEquation"
  | "transparent"
  | "depthWrite";

type BlendMode = "normal" | "additive" | "max";

/** What each property is set to: code, the same in every locale. */
const MATERIAL_VALUES: Record<MaterialProperty, string> = {
  blending: "CustomBlending",
  blendEquation: "MaxEquation",
  transparent: "true",
  depthWrite: "false",
};

/**
 * How each mode is set and what it computes for the colour, with src the
 * fragment and dst what is already on screen. Three's own settings, read
 * from `WebGLState.setBlending` (no premultiplied alpha).
 */
const BLEND_MODES: Record<BlendMode, { setting: string; formula: string }> = {
  normal: {
    setting: "NormalBlending",
    formula: "src × α + dst × (1 − α)",
  },
  additive: { setting: "AdditiveBlending", formula: "src × α + dst" },
  max: { setting: "CustomBlending + MaxEquation", formula: "max(src, dst)" },
};

type MaterialRow = {
  id: string;
  property: ReactNode;
  value: ReactNode;
  role: ReactNode;
  reason: ReactNode;
};

type BlendRow = {
  id: string;
  mode: ReactNode;
  formula: ReactNode;
  black: ReactNode;
  overlap: ReactNode;
  fade: ReactNode;
};

const getMaterialTable = (labels: Unit11Content["materialTable"]) => {
  const columns: Column<MaterialRow>[] = [
    { key: "property", label: labels.columns.property },
    { key: "value", label: labels.columns.value },
    { key: "role", label: labels.columns.role },
    { key: "reason", label: labels.columns.reason },
  ];

  const rows: MaterialRow[] = (
    Object.keys(MATERIAL_VALUES) as MaterialProperty[]
  ).map((property) => ({
    id: property,
    property: <Code>{property}</Code>,
    value: <Code>{MATERIAL_VALUES[property]}</Code>,
    ...labels.rows[property],
  }));

  return { columns, rows };
};

const getBlendTable = (labels: Unit11Content["blendTable"]) => {
  const columns: Column<BlendRow>[] = [
    { key: "mode", label: labels.columns.mode },
    { key: "formula", label: labels.columns.formula },
    { key: "black", label: labels.columns.black },
    { key: "overlap", label: labels.columns.overlap },
    { key: "fade", label: labels.columns.fade },
  ];

  const rows: BlendRow[] = (Object.keys(BLEND_MODES) as BlendMode[]).map(
    (mode) => ({
      id: mode,
      mode: <Code>{BLEND_MODES[mode].setting}</Code>,
      formula: <Code>{BLEND_MODES[mode].formula}</Code>,
      ...labels.rows[mode],
    }),
  );

  return { columns, rows };
};

export type { BlendMode, MaterialProperty };
export { getBlendTable, getMaterialTable };
