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
import { getBlendTable, getMaterialTable, useUnit11Content } from "../_content";

const Notes = () => {
  const content = useUnit11Content();
  const ui = getLabUi();
  const { materialTable, blendTable } = content;
  const material = getMaterialTable(materialTable);
  const blend = getBlendTable(blendTable);

  return (
    <>
      <NotesHeader unitId="11">{content.intro}</NotesHeader>

      <NotesSection title={ui.sections.progress}>
        <StepList items={content.steps} />
      </NotesSection>

      <NotesSection title={materialTable.title}>
        <p className="mb-4 text-parchment/90">{materialTable.intro}</p>
        <DataTable
          caption={materialTable.caption}
          columns={material.columns}
          rows={material.rows}
        />
        <dl className="mt-6 space-y-4">
          {materialTable.terms.map((term) => (
            <div key={term.title}>
              <dt className="font-semibold text-parchment">{term.title}</dt>
              <dd className="mt-1.5 text-parchment/90">{term.body}</dd>
            </div>
          ))}
        </dl>
      </NotesSection>

      <NotesSection title={blendTable.title}>
        <p className="mb-4 text-parchment/90">{blendTable.intro}</p>
        <DataTable
          caption={blendTable.caption}
          columns={blend.columns}
          rows={blend.rows}
        />
      </NotesSection>

      <ConceptList items={content.concepts} />
      {content.pitfalls.length > 0 && <PitfallList items={content.pitfalls} />}
      <VerificationList items={content.verifications} />
    </>
  );
};

export default Notes;
