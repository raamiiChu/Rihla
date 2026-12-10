import {
  ConceptList,
  NotesHeader,
  NotesSection,
  PitfallList,
  StepList,
  VerificationList,
} from "@/app/lab/_components";
import { getLabUi } from "@/app/lab/_i18n";
import { useUnit15Content } from "../_content";

const Notes = () => {
  const content = useUnit15Content();
  const ui = getLabUi();

  return (
    <>
      <NotesHeader unitId="15">{content.intro}</NotesHeader>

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
