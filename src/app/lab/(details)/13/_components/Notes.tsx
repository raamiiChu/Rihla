import {
  ConceptList,
  NotesHeader,
  NotesSection,
  PitfallList,
  StepList,
  VerificationList,
} from "@/app/lab/_components";
import { getLabUi } from "@/app/lab/_i18n";
import { useUnit13Content } from "../_content";

const Notes = () => {
  const content = useUnit13Content();
  const ui = getLabUi();

  return (
    <>
      <NotesHeader unitId="13">{content.intro}</NotesHeader>

      <NotesSection title={ui.sections.progress}>
        <StepList items={content.steps} />
      </NotesSection>

      <ConceptList items={content.concepts} />
      {content.pitfalls.length > 0 && <PitfallList items={content.pitfalls} />}
      <VerificationList items={content.verifications} />
    </>
  );
};

export default Notes;
