import { NotesNav } from "@/app/lab/_components";
import BezierPreview from "./_components/preview/BezierPreview";
import LayeredStarPreview from "./_components/preview/LayeredStarPreview";
import SineWavesPreview from "./_components/preview/SineWavesPreview";
import SpiralPreview from "./_components/preview/SpiralPreview";
import ShapeSection from "./_components/ShapeSection";
import { useShapesContent } from "./_content";
import type { PreviewStrings, ShapeId } from "./_content/types";

/**
 * Each shape's live preview, or `null` for shapes explained without one; the
 * strings cross into the client as props.
 */
const renderPreview = (id: ShapeId, strings: PreviewStrings) => {
  switch (id) {
    case "spiral":
      return <SpiralPreview {...strings.spiral} />;
    case "sine-waves":
      return <SineWavesPreview {...strings.sineWaves} />;
    case "layered-star":
      return <LayeredStarPreview {...strings.layeredStar} />;
    case "bezier":
      return <BezierPreview {...strings.bezier} />;
    case "function-graph":
    case "circle":
    case "parts":
      return null;
  }
};

/**
 * The maths behind each station's morph target, with live previews for
 * picking the parameters. Not a syllabus unit.
 */
const ShapesPage = () => {
  const content = useShapesContent();

  return (
    <article className="px-6 py-12 lg:px-12 lg:py-16">
      <div className="mx-auto max-w-prose text-body">
        <NotesNav />

        <header className="mt-8">
          <h1 className="text-3xl text-parchment">{content.title}</h1>
          <p className="mt-4 text-parchment/90">{content.intro}</p>
        </header>

        <nav aria-label={content.contentsLabel} className="mt-10">
          <h2 className="mb-3 text-xs tracking-widest text-gold/80">
            {content.contentsLabel}
          </h2>
          <ol className="list-decimal space-y-1.5 ps-5 marker:text-muted-foreground/70">
            <li>
              <a
                href="#basics"
                className="text-parchment/90 transition-colors hover:text-gold hover:underline"
              >
                {content.basics.title}
              </a>
            </li>
            {content.shapes.map(({ id, name }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="text-parchment/90 transition-colors hover:text-gold hover:underline"
                >
                  {name}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <section id="basics" className="mt-16 scroll-mt-8">
          <h2 className="text-2xl text-parchment">{content.basics.title}</h2>
          <div className="mt-4 rounded-lg border border-gold/20 bg-gold/5 p-5">
            <p className="text-xs tracking-widest text-gold/80">
              {content.labels.eli5}
            </p>
            <p className="mt-2 text-parchment/90">{content.basics.eli5}</p>
          </div>
          <div className="mt-6 space-y-3 text-parchment/90">
            {content.basics.details}
          </div>
        </section>

        {content.shapes.map((shape) => (
          <ShapeSection
            key={shape.id}
            shape={shape}
            labels={content.labels}
            preview={renderPreview(shape.id, content.preview)}
          />
        ))}
      </div>
    </article>
  );
};

export default ShapesPage;
