import { useId } from "react";
import type { ScenarioData } from "../experienceContract";
import { CODE_LABEL } from "../experienceCopy";

export function AnnotatedCode({ code }: { code: NonNullable<ScenarioData["code"]> }) {
  const baseId = useId();
  return (
    <ol aria-label={CODE_LABEL} data-language={code.language} className="overflow-x-auto rounded-md border border-line bg-surface py-2">
      {code.lines.map((line, index) => (
        <li key={index} aria-describedby={line.note ? `${baseId}-${index}` : undefined} className="px-3">
          <code className="font-mono text-[13px] whitespace-pre text-ink">{line.text}</code>
          {line.note ? <p id={`${baseId}-${index}`} className="mb-1 border-l-2 border-ink-3 pl-2 text-xs text-ink-2">{line.note}</p> : null}
        </li>
      ))}
    </ol>
  );
}
