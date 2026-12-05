import type { ReactNode } from "react";
import { Code, type Column } from "@/app/lab/_components";
import type { Unit12Content } from "./types";

type ApiKey =
  | "effectComposer"
  | "frameBufferType"
  | "luminanceThreshold"
  | "luminanceSmoothing"
  | "intensity"
  | "radius"
  | "mipmapBlur";

type ToneMappingMode =
  | "none"
  | "linear"
  | "reinhard"
  | "aces"
  | "agx"
  | "neutral";

/**
 * Each API's name and default as installed: @react-three/postprocessing 3.2.2
 * and postprocessing 6.39.6. Code, the same in every locale.
 */
const APIS: Record<ApiKey, { name: string; fallback: string }> = {
  effectComposer: { name: "EffectComposer", fallback: "—" },
  frameBufferType: { name: "frameBufferType", fallback: "HalfFloatType" },
  luminanceThreshold: { name: "luminanceThreshold", fallback: "1" },
  luminanceSmoothing: { name: "luminanceSmoothing", fallback: "0.03" },
  intensity: { name: "intensity", fallback: "1" },
  radius: { name: "radius", fallback: "0.85" },
  mipmapBlur: { name: "mipmapBlur", fallback: "true" },
};

/** three 0.187's constants, in the order the table lists them. */
const TONE_MAPPING_MODES: Record<ToneMappingMode, string> = {
  none: "NoToneMapping",
  linear: "LinearToneMapping",
  reinhard: "ReinhardToneMapping",
  aces: "ACESFilmicToneMapping",
  agx: "AgXToneMapping",
  neutral: "NeutralToneMapping",
};

type ToneCaseKey =
  | "bloomOnTrue"
  | "bloomOnFalse"
  | "bloomOffTrue"
  | "bloomOffFalse";

/** The three conditions three checks, for each combination of the toggles. */
const TONE_CASES: Record<
  ToneCaseKey,
  { bloom: boolean; toneMapped: boolean; screen: boolean; renderer: string }
> = {
  bloomOnTrue: {
    bloom: true,
    toneMapped: true,
    screen: false,
    renderer: "NoToneMapping",
  },
  bloomOnFalse: {
    bloom: true,
    toneMapped: false,
    screen: false,
    renderer: "NoToneMapping",
  },
  bloomOffTrue: {
    bloom: false,
    toneMapped: true,
    screen: true,
    renderer: "ACESFilmicToneMapping",
  },
  bloomOffFalse: {
    bloom: false,
    toneMapped: false,
    screen: true,
    renderer: "ACESFilmicToneMapping",
  },
};

type OverlapKey = "gold" | "teal" | "max" | "additive";

/**
 * Linear values at brightness 1, worked out by hand from GLYPH_COLOR and
 * STAR_COLOR. `multiplier` is 1 ÷ luminance: where it crosses a threshold of 1.
 */
const OVERLAPS: Record<
  OverlapKey,
  { r: string; g: string; b: string; luminance: string; multiplier: string }
> = {
  gold: {
    r: "0.694",
    g: "0.445",
    b: "0.144",
    luminance: "0.476",
    multiplier: "2.10",
  },
  teal: {
    r: "0.050",
    g: "0.479",
    b: "0.584",
    luminance: "0.396",
    multiplier: "2.53",
  },
  max: {
    r: "0.694",
    g: "0.479",
    b: "0.584",
    luminance: "0.532",
    multiplier: "1.88",
  },
  additive: {
    r: "0.744",
    g: "0.924",
    b: "0.728",
    luminance: "0.872",
    multiplier: "1.15",
  },
};

type ApiRow = {
  id: string;
  api: ReactNode;
  role: ReactNode;
  fallback: ReactNode;
};
type ToneRow = { id: string; constant: ReactNode; character: ReactNode };

const getApiTable = (labels: Unit12Content["apiTable"]) => {
  const columns: Column<ApiRow>[] = [
    { key: "api", label: labels.columns.api },
    { key: "role", label: labels.columns.role },
    { key: "fallback", label: labels.columns.fallback },
  ];

  const rows: ApiRow[] = (Object.keys(APIS) as ApiKey[]).map((key) => ({
    id: key,
    api: <Code>{APIS[key].name}</Code>,
    role: labels.rows[key],
    fallback: <Code>{APIS[key].fallback}</Code>,
  }));

  return { columns, rows };
};

const getToneMappingTable = (labels: Unit12Content["toneMapping"]) => {
  const columns: Column<ToneRow>[] = [
    { key: "constant", label: labels.columns.constant },
    { key: "character", label: labels.columns.character },
  ];

  const rows: ToneRow[] = (
    Object.keys(TONE_MAPPING_MODES) as ToneMappingMode[]
  ).map((mode) => ({
    id: mode,
    constant: <Code>{TONE_MAPPING_MODES[mode]}</Code>,
    character: labels.rows[mode],
  }));

  return { columns, rows };
};

type ToneCaseRow = {
  id: string;
  bloom: ReactNode;
  toneMapped: ReactNode;
  screen: ReactNode;
  renderer: ReactNode;
  result: ReactNode;
};

const mark = (value: boolean) => (value ? "✓" : "✗");

const getToneCaseTable = (labels: Unit12Content["toneMapping"]["cases"]) => {
  const columns: Column<ToneCaseRow>[] = [
    { key: "bloom", label: "Bloom" },
    { key: "toneMapped", label: "toneMapped" },
    { key: "screen", label: labels.columns.screen },
    { key: "renderer", label: labels.columns.renderer },
    { key: "result", label: labels.columns.result },
  ];

  const rows: ToneCaseRow[] = (Object.keys(TONE_CASES) as ToneCaseKey[]).map(
    (key) => ({
      id: key,
      bloom: mark(TONE_CASES[key].bloom),
      toneMapped: <Code>{String(TONE_CASES[key].toneMapped)}</Code>,
      screen: mark(TONE_CASES[key].screen),
      renderer: <Code>{TONE_CASES[key].renderer}</Code>,
      result: labels.rows[key],
    }),
  );

  return { columns, rows };
};

type OverlapRow = {
  id: string;
  line: ReactNode;
  r: ReactNode;
  g: ReactNode;
  b: ReactNode;
  luminance: ReactNode;
  multiplier: ReactNode;
};

const getOverlapTable = (labels: Unit12Content["overlap"]) => {
  const columns: Column<OverlapRow>[] = [
    { key: "line", label: labels.columns.line },
    { key: "r", label: "R" },
    { key: "g", label: "G" },
    { key: "b", label: "B" },
    { key: "luminance", label: labels.columns.luminance },
    { key: "multiplier", label: labels.columns.multiplier },
  ];

  const rows: OverlapRow[] = (Object.keys(OVERLAPS) as OverlapKey[]).map(
    (key) => ({
      id: key,
      line: labels.rows[key],
      r: OVERLAPS[key].r,
      g: OVERLAPS[key].g,
      b: OVERLAPS[key].b,
      luminance: OVERLAPS[key].luminance,
      multiplier: `${OVERLAPS[key].multiplier}×`,
    }),
  );

  return { columns, rows };
};

export type { ApiKey, OverlapKey, ToneCaseKey, ToneMappingMode };
export { getApiTable, getOverlapTable, getToneCaseTable, getToneMappingTable };
