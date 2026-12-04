import type { ReactNode } from "react";
import { Ar, type Column } from "@/app/lab/_components";
import type { Unit10Content } from "./types";

type Labels = Unit10Content["contourTable"];

/** What each contour of دهلي is, for its label. */
type ContourPart = "body" | "outline" | "hole" | "dots";

type ContourRow = {
  id: string;
  order: number;
  glyph: number;
  part: ReactNode;
  centerX: string;
  points: number;
};

/**
 * Amiri's دهلي after splitContours and sampleContour at a spacing of 2 font
 * units, sorted right to left by centerX. `glyph` is the index in fontkit's
 * visual order (0 is the leftmost, ي). The numbers are the same in every
 * locale; only the labels change.
 */
const CONTOURS: {
  id: string;
  glyph: number;
  letter: string;
  part: ContourPart;
  centerX: number;
  points: number;
}[] = [
  {
    id: "dal",
    glyph: 3,
    letter: "د",
    part: "body",
    centerX: 1346.8,
    points: 715,
  },
  {
    id: "ha-hole-right",
    glyph: 2,
    letter: "ه",
    part: "hole",
    centerX: 931.4,
    points: 200,
  },
  {
    id: "ha-outline",
    glyph: 2,
    letter: "ه",
    part: "outline",
    centerX: 844.7,
    points: 715,
  },
  {
    id: "ha-hole-left",
    glyph: 2,
    letter: "ه",
    part: "hole",
    centerX: 801.1,
    points: 152,
  },
  {
    id: "lam",
    glyph: 1,
    letter: "ل",
    part: "body",
    centerX: 566.8,
    points: 1030,
  },
  {
    id: "ya-body",
    glyph: 0,
    letter: "ي",
    part: "body",
    centerX: 360.4,
    points: 1221,
  },
  {
    id: "ya-dots",
    glyph: 0,
    letter: "ي",
    part: "dots",
    centerX: 326.5,
    points: 336,
  },
];

const getContourTable = (labels: Labels) => {
  const columns: Column<ContourRow>[] = [
    { key: "order", label: labels.columns.order, numeric: true },
    { key: "glyph", label: "glyph", numeric: true },
    { key: "part", label: labels.columns.part },
    { key: "centerX", label: "centerX", numeric: true },
    { key: "points", label: labels.columns.points, numeric: true },
  ];

  const rows: ContourRow[] = CONTOURS.map(
    ({ id, glyph, letter, part, centerX, points }, order) => ({
      id,
      order,
      glyph,
      part: (
        <>
          <Ar>{letter}</Ar> {labels.parts[part]}
        </>
      ),
      centerX: centerX.toFixed(1),
      points,
    }),
  );

  return { columns, rows };
};

export type { ContourPart };
export { getContourTable };
