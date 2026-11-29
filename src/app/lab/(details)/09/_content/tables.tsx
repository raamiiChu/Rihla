import type { Column } from "@/app/lab/_components";
import type { Unit09Content } from "./types";

type Labels = Unit09Content["measurements"];

type MetricId =
  | "heapRange"
  | "heapDrops"
  | "scripting"
  | "system"
  | "gcMatches"
  | "minorGc"
  | "majorGc"
  | "cppGc"
  | "gcTotal";

type MeasurementRow = {
  id: MetricId;
  metric: string;
  writeBuffer: string;
  rebuildEveryFrame: string;
};

/**
 * Ten-second recordings of /lab/09 in Chrome DevTools, the switch off and
 * then on. The numbers are the same in every locale; only the labels change.
 * "—" means the event did not appear in Bottom-up at all.
 */
const MEASUREMENTS: Record<MetricId, [off: string, on: string]> = {
  heapRange: ["49.3–50.0 MB", "48.7–49.8 MB"],
  heapDrops: ["1", "3"],
  scripting: ["333", "492"],
  system: ["343", "552"],
  gcMatches: ["480", "865"],
  minorGc: ["1.1", "4.9"],
  majorGc: ["—", "6.1"],
  cppGc: ["—", "9.7"],
  gcTotal: ["1.1", "20.7"],
};

const getMeasurementTable = (labels: Labels) => {
  const columns: Column<MeasurementRow>[] = [
    { key: "metric", label: labels.columns.metric },
    { key: "writeBuffer", label: labels.columns.writeBuffer, numeric: true },
    {
      key: "rebuildEveryFrame",
      label: labels.columns.rebuildEveryFrame,
      numeric: true,
    },
  ];

  const rows = (Object.keys(MEASUREMENTS) as MetricId[]).map((id) => {
    const [writeBuffer, rebuildEveryFrame] = MEASUREMENTS[id];
    return { id, metric: labels.metrics[id], writeBuffer, rebuildEveryFrame };
  });

  return { columns, rows };
};

export type { MetricId };
export { getMeasurementTable };
