import type { ReactNode } from "react";
import { Code } from "@/app/lab/_components";
import type { ShapeEntry, ShapesContent } from "../_content/types";

type ShapeSectionProps = {
  shape: ShapeEntry;
  labels: ShapesContent["labels"];
  preview: ReactNode;
};

const Heading = ({ children }: { children: ReactNode }) => (
  <h3 className="mt-8 text-xs tracking-widest text-gold/80">{children}</h3>
);

/** One shape: plain words, where it is used, the maths, its parameters, then the preview if it has one. */
const ShapeSection = ({ shape, labels, preview }: ShapeSectionProps) => (
  <section id={shape.id} className="mt-16 scroll-mt-8">
    <h2 className="text-2xl text-parchment">{shape.name}</h2>

    <div className="mt-4 rounded-lg border border-gold/20 bg-gold/5 p-5">
      <p className="text-xs tracking-widest text-gold/80">{labels.eli5}</p>
      <p className="mt-2 text-parchment/90">{shape.eli5}</p>
    </div>

    <Heading>{labels.station}</Heading>
    <p className="mt-3 text-parchment/90">{shape.station}</p>

    <Heading>{labels.details}</Heading>
    <div className="mt-3 space-y-3 text-parchment/90">{shape.details}</div>

    <Heading>{labels.params}</Heading>
    <dl className="mt-3 space-y-3">
      {shape.params.map((param) => (
        <div key={param.name}>
          <dt>
            <Code>{param.name}</Code>
          </dt>
          <dd className="mt-1 text-parchment/90">{param.body}</dd>
        </div>
      ))}
    </dl>

    {preview && (
      <>
        <Heading>{labels.preview}</Heading>
        <div className="mt-3">{preview}</div>
      </>
    )}
  </section>
);

export default ShapeSection;
