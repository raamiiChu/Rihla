import { DemoPane, NotesPane } from "@/app/lab/_components";
import { SmoothScroll } from "@/components";
import { Demo, Notes } from "./_components";
import { useUnit16Content } from "./_content";

const Lab16Page = () => {
  const { demoCaption, demoLabels } = useUnit16Content();

  return (
    <>
      <DemoPane caption={demoCaption}>
        <Demo labels={demoLabels} />
      </DemoPane>

      <NotesPane>
        <Notes />
      </NotesPane>

      <SmoothScroll />
    </>
  );
};

export default Lab16Page;
