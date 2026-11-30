import {
  ConceptList,
  DataTable,
  NotesHeader,
  NotesSection,
  PitfallList,
  StepList,
  VerificationList,
} from "@/app/lab/_components";
import { getLabUi } from "@/app/lab/_i18n";
import { getContourTable, useUnit10Content } from "../_content";
import Pipeline from "./Pipeline";

const Notes = () => {
  const content = useUnit10Content();
  const ui = getLabUi();
  const { pipeline, contourTable } = content;
  const contours = getContourTable(contourTable);

  return (
    <>
      <NotesHeader unitId="10">{content.intro}</NotesHeader>

      <NotesSection title={ui.sections.progress}>
        <StepList items={content.steps} />
      </NotesSection>

      <NotesSection title={pipeline.title}>
        <p className="mb-4 text-parchment/90">{pipeline.intro}</p>
        <Pipeline stages={pipeline.stages} />
      </NotesSection>

      <NotesSection title={contourTable.title}>
        <p className="mb-4 text-parchment/90">{contourTable.intro}</p>
        <DataTable
          caption={contourTable.caption}
          columns={contours.columns}
          rows={contours.rows}
        />
        <dl className="mt-6">
          <dt className="font-semibold text-parchment">
            {contourTable.observation.title}
          </dt>
          <dd className="mt-1.5 text-parchment/90">
            {contourTable.observation.body}
          </dd>
        </dl>
      </NotesSection>

      <ConceptList items={content.concepts} />
      {content.pitfalls.length > 0 && <PitfallList items={content.pitfalls} />}
      <VerificationList items={content.verifications} />
    </>
  );
};

export default Notes;
