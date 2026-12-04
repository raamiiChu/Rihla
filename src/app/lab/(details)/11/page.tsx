import { DemoPane, NotesPane } from "@/app/lab/_components";
import { Demo, Notes } from "./_components";
import { useUnit11Content } from "./_content";

const Lab11Page = () => {
  const { demoCaption, demoLabels } = useUnit11Content();

  return (
    <>
      <DemoPane caption={demoCaption}>
        <Demo labels={demoLabels} />
      </DemoPane>

      <NotesPane>
        <Notes />
      </NotesPane>
    </>
  );
};

export default Lab11Page;
