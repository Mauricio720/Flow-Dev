import type { Ref } from "react";
import { sourceLines, type SourceRange } from "../sourceSegments";

type Props = { text: string; range?: SourceRange | null; markRef?: Ref<HTMLElement> };

export function SourceText({ text, range = null, markRef }: Props) {
  const lines = sourceLines(text, range);
  const firstMarked = lines.find((line) => line.parts.some((part) => part.marked))?.number;
  return (
    <pre className="overflow-x-auto rounded-md border border-line bg-surface py-2 font-mono text-xs leading-relaxed text-ink">
      {lines.map((line) => (
        <div key={line.number} className="flex gap-3 px-3">
          <span aria-hidden="true" className="w-8 shrink-0 text-right text-ink-3 select-none">{line.number}</span>
          <span className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">
            {line.parts.map((part, index) => part.marked ? <mark key={index} ref={line.number === firstMarked ? markRef : undefined} className="rounded-[2px] bg-ink/15 font-semibold text-ink underline">{part.text}</mark> : <span key={index}>{part.text}</span>)}
          </span>
        </div>
      ))}
    </pre>
  );
}
