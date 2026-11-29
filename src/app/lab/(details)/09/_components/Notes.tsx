import {
  type Concept,
  ConceptList,
  DataTable,
  NotesHeader,
  NotesSection,
  PitfallList,
  StepList,
  VerificationList,
} from "@/app/lab/_components";
import { getLabUi } from "@/app/lab/_i18n";
import { getMeasurementTable, useUnit09Content } from "../_content";
import InterleavedDiagram from "./InterleavedDiagram";

/** Titled points inside a section of their own, laid out like the concepts. */
const PointList = ({ items }: { items: Concept[] }) => (
  <dl className="space-y-6">
    {items.map((item) => (
      <div key={item.title}>
        <dt className="font-semibold text-parchment">{item.title}</dt>
        <dd className="mt-1.5 text-parchment/90">{item.body}</dd>
      </div>
    ))}
  </dl>
);

const Notes = () => {
  const content = useUnit09Content();
  const ui = getLabUi();
  const { interleaved, measurements } = content;
  const measurementTable = getMeasurementTable(measurements);

  return (
    <>
      <NotesHeader unitId="09">{content.intro}</NotesHeader>

      <NotesSection title={ui.sections.progress}>
        <StepList items={content.steps} />
      </NotesSection>

      <NotesSection title={interleaved.title}>
        <p className="text-parchment/90">{interleaved.intro}</p>
        <InterleavedDiagram labels={interleaved.diagramLabels} />
        <PointList items={interleaved.points} />
      </NotesSection>

      <NotesSection title={measurements.title}>
        <p className="mb-6 text-parchment/90">{measurements.intro}</p>
        <div className="mb-6">
          <PointList items={measurements.background} />
        </div>
        <DataTable
          caption={measurements.caption}
          columns={measurementTable.columns}
          rows={measurementTable.rows}
        />
        <div className="mt-6">
          <PointList items={measurements.points} />
        </div>
      </NotesSection>

      <ConceptList items={content.concepts} />
      <PitfallList items={content.pitfalls} />
      <VerificationList items={content.verifications} />
    </>
  );
};

export default Notes;
