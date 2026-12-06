import { NotesNav } from "@/app/lab/_components";
import PatternEntry from "./_components/PatternEntry";
import { usePatternsContent } from "./_content";
import type { PatternId } from "./_content/types";

/**
 * Design patterns this project actually uses, each with where to find it.
 * Not a syllabus unit: it collects what the units and production work turn up.
 */
const PatternsPage = () => {
  const content = usePatternsContent();
  const names = new Map(content.patterns.map(({ id, name }) => [id, name]));
  const nameOf = (id: PatternId) => names.get(id) ?? id;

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
            {content.patterns.map(({ id, name }) => (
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

        {content.patterns.map((pattern) => (
          <PatternEntry
            key={pattern.id}
            pattern={pattern}
            labels={content.labels}
            nameOf={nameOf}
          />
        ))}
      </div>
    </article>
  );
};

export default PatternsPage;
