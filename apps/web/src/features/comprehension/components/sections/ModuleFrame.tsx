import { useId, type ReactNode } from "react";
import type { Module } from "@flow-dev/api";
import { cn } from "@/lib/utils";
import type { ModuleAccess } from "../../moduleContract";
import { LEARNS_LABEL } from "../../moduleCopy";
import { EvidenceButton } from "../evidence/EvidenceButton";

const EMPHASIS_CLASS: Record<Module["emphasis"], string> = {
  lead: "rounded-xl border border-ink-3 bg-raised p-5",
  standard: "rounded-xl border border-line bg-raised p-4",
  compact: "border-l-2 border-line pl-3",
};
const READING_TYPES: Module["type"][] = ["text", "table", "illustration", "chart", "cases", "code"];
const READING_WIDTH = "w-full max-w-4xl";
const TITLE_CLASS: Record<Module["emphasis"], string> = { lead: "text-[17px]", standard: "text-[15px]", compact: "text-sm" };

type Props = { module: Module; access: ModuleAccess; children: ReactNode };

function Purpose({ module, access }: { module: Module; access: ModuleAccess }) {
  const question = module.questionId ? access.questionsById.get(module.questionId) : undefined;
  if (!question) return null;
  return (
    <div className="max-w-[65ch] space-y-1">
      <p className="text-sm text-ink-2">{question.text}</p>
      {question.learns ? <p className="text-xs text-ink-3">{LEARNS_LABEL}: {question.learns}</p> : null}
    </div>
  );
}

export function ModuleFrame({ module, access, children }: Props) {
  const titleId = useId();
  const title = <h3 id={titleId} className={cn("font-semibold text-ink [overflow-wrap:anywhere]", TITLE_CLASS[module.emphasis])}>{module.title}</h3>;
  const evidence = <EvidenceButton label={module.title} unitIds={module.unitIds} access={access} />;
  const frame = cn("min-w-0 space-y-3", EMPHASIS_CLASS[module.emphasis], READING_TYPES.includes(module.type) && READING_WIDTH);
  if (module.depth === "detail") {
    return (
      <details data-emphasis={module.emphasis} className={frame}>
        <summary className="cursor-pointer [&>h3]:inline">{title}</summary>
        <div className="space-y-3 pt-3">{evidence}<Purpose module={module} access={access} />{children}</div>
      </details>
    );
  }
  return (
    <article aria-labelledby={titleId} data-emphasis={module.emphasis} className={frame}>
      <header className="flex items-start justify-between gap-2">{title}{evidence}</header>
      <Purpose module={module} access={access} />
      {children}
    </article>
  );
}
