import { DemoPane, NotesPane } from "@/app/lab/_components";
import { Demo, Notes } from "./_components";
import { useUnit10Content } from "./_content";

const Lab10Page = () => {
  const { demoCaption, demoLabels } = useUnit10Content();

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

export default Lab10Page;
