import { DemoPane, NotesPane } from "@/app/lab/_components";
import { Demo, Notes } from "./_components";
import { useUnit15Content } from "./_content";

const Lab15Page = () => {
  const { demoCaption, demoLabels } = useUnit15Content();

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

export default Lab15Page;
