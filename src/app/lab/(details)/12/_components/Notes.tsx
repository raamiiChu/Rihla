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
import {
  getApiTable,
  getOverlapTable,
  getToneCaseTable,
  getToneMappingTable,
  useUnit12Content,
} from "../_content";

const TermList = ({ items }: { items: Concept[] }) => (
  <dl className="mt-6 space-y-4">
    {items.map((term) => (
      <div key={term.title}>
        <dt className="font-semibold text-parchment">{term.title}</dt>
        <dd className="mt-1.5 text-parchment/90">{term.body}</dd>
      </div>
    ))}
  </dl>
);

const Notes = () => {
  const content = useUnit12Content();
  const ui = getLabUi();
  const { apiTable, toneMapping, overlap } = content;
  const api = getApiTable(apiTable);
  const tone = getToneMappingTable(toneMapping);
  const toneCases = getToneCaseTable(toneMapping.cases);
  const cross = getOverlapTable(overlap);

  return (
    <>
      <NotesHeader unitId="12">{content.intro}</NotesHeader>

      <NotesSection title={ui.sections.progress}>
        <StepList items={content.steps} />
      </NotesSection>

      <NotesSection title={apiTable.title}>
        <p className="mb-4 text-parchment/90">{apiTable.intro}</p>
        <DataTable
          caption={apiTable.caption}
          columns={api.columns}
          rows={api.rows}
        />
      </NotesSection>

      <NotesSection title={toneMapping.title}>
        <p className="mb-4 text-parchment/90">{toneMapping.intro}</p>
        <DataTable
          caption={toneMapping.caption}
          columns={tone.columns}
          rows={tone.rows}
        />
        <TermList items={toneMapping.terms} />
        <p className="mt-8 mb-4 text-parchment/90">{toneMapping.cases.intro}</p>
        <DataTable
          caption={toneMapping.cases.caption}
          columns={toneCases.columns}
          rows={toneCases.rows}
        />
      </NotesSection>

      <NotesSection title={overlap.title}>
        <p className="mb-4 text-parchment/90">{overlap.intro}</p>
        <DataTable
          caption={overlap.caption}
          columns={cross.columns}
          rows={cross.rows}
        />
        <TermList items={overlap.terms} />
      </NotesSection>

      <ConceptList items={content.concepts} />
      {content.pitfalls.length > 0 && <PitfallList items={content.pitfalls} />}
      <VerificationList items={content.verifications} />
    </>
  );
};

export default Notes;
