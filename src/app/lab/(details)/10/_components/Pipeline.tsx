import type { ReactNode } from "react";
import { getLabUi } from "@/app/lab/_i18n";

type Stage = {
  id: string;
  /** The function or tool doing the work, shown as code. */
  name: string;
  body: ReactNode;
  done: boolean;
};

/**
 * The build script's stages from text to JSON, in the order they run, each
 * with its own done state: the pipeline outlives this unit, so it reads as a
 * map rather than a to-do list.
 */
const Pipeline = ({ stages }: { stages: Stage[] }) => {
  const ui = getLabUi();

  return (
    <ol className="space-y-3">
      {stages.map((stage, position) => (
        <li key={stage.id} className="flex items-baseline gap-3">
          <span
            className={`text-xs tabular-nums ${stage.done ? "text-gold/80" : "text-muted-foreground"}`}
          >
            {String(position + 1).padStart(2, "0")}
          </span>
          <div className="min-w-0">
            <code
              className={`text-sm ${stage.done ? "text-gold" : "text-parchment/80"}`}
            >
              {stage.name}
            </code>
            <p className="mt-0.5 text-sm text-parchment/90">{stage.body}</p>
          </div>
          <span
            className={`ms-auto shrink-0 text-xs ${stage.done ? "text-gold" : "text-muted-foreground"}`}
          >
            {stage.done ? ui.step.done : ui.step.todo}
          </span>
        </li>
      ))}
    </ol>
  );
};

export type { Stage };
export default Pipeline;
