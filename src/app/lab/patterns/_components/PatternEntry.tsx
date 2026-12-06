import Link from "next/link";
import { Code } from "@/app/lab/_components";
import { useLabLocale } from "@/app/lab/_i18n";
import { UNITS } from "@/app/lab/const";
import type { Pattern, PatternsContent } from "../_content/types";
import { PATTERN_UNITS } from "../_content/units";

type PatternEntryProps = {
  pattern: Pattern;
  labels: PatternsContent["labels"];
  /** Looks up a related pattern's name by id. */
  nameOf: (id: Pattern["id"]) => string;
};

/** One pattern: plain-words summary first, then the details and where it is used. */
const PatternEntry = ({ pattern, labels, nameOf }: PatternEntryProps) => {
  const locale = useLabLocale();
  const units = PATTERN_UNITS[pattern.id].map((unitId) => {
    const unit = UNITS.find(({ id }) => id === unitId);
    if (!unit) {
      throw new Error(`Unknown lab unit: ${unitId}`);
    }
    return unit;
  });

  return (
    <section id={pattern.id} className="mt-16 scroll-mt-8">
      <h2 className="text-2xl text-parchment">{pattern.name}</h2>

      <div className="mt-4 rounded-lg border border-gold/20 bg-gold/5 p-5">
        <p className="text-xs tracking-widest text-gold/80">{labels.eli5}</p>
        <p className="mt-2 text-parchment/90">{pattern.eli5}</p>
      </div>

      <h3 className="mt-8 text-xs tracking-widest text-gold/80">
        {labels.details}
      </h3>
      <div className="mt-3 space-y-3 text-parchment/90">{pattern.details}</div>

      <h3 className="mt-8 text-xs tracking-widest text-gold/80">
        {labels.inProject}
      </h3>
      <dl className="mt-3 space-y-4">
        {pattern.inProject.map((use) => (
          <div key={use.where}>
            <dt>
              <Code>{use.where}</Code>
            </dt>
            <dd className="mt-1.5 text-parchment/90">{use.body}</dd>
          </div>
        ))}
      </dl>

      {units.length > 0 && (
        <>
          <h3 className="mt-8 text-xs tracking-widest text-gold/80">
            {labels.labUnits}
          </h3>
          <ul className="mt-3 flex flex-col gap-2">
            {units.map((unit) => (
              <li key={unit.id} className="space-x-2">
                <span className="text-muted-foreground tabular-nums">
                  {unit.id}.
                </span>
                <Link
                  href={`/lab/${unit.id}`}
                  target="_blank"
                  className="text-parchment/90 transition-colors hover:text-gold hover:underline"
                >
                  {unit.title[locale]}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {pattern.related.length > 0 && (
        <p className="mt-8 text-sm text-muted-foreground">
          {labels.related}
          {pattern.related.map((id, index) => (
            <span key={id}>
              {index > 0 && " · "}
              <a
                href={`#${id}`}
                className="text-parchment/90 underline decoration-parchment/30 underline-offset-4 transition-colors hover:text-gold"
              >
                {nameOf(id)}
              </a>
            </span>
          ))}
        </p>
      )}
    </section>
  );
};

export default PatternEntry;
