import { useId } from "react";
import { cn } from "@/lib/utils";
import { CODE_LABEL } from "../../experienceCopy";
import { CHANGE_TEXT, MARKED_LINE } from "../../interactiveCopy";
import type { ModuleOf } from "../../moduleContract";

type Code = NonNullable<ModuleOf<"code">["pane"]["code"]>;

const SIGN = { added: "+", removed: "−" } as const;

function Line({ line, number, marked }: { line: Code["lines"][number]; number: number; marked: boolean }) {
  const noteId = useId();
  return (
    <li data-marked={marked || undefined} aria-describedby={line.note ? noteId : undefined} className={cn("border-l-4 border-transparent px-2 whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none", marked && "border-ink bg-ink/10")}>
      <span aria-hidden="true" className="mr-2 inline-block w-8 text-right font-mono text-xs text-ink-3 select-none">{marked ? "▸" : ""}{number}</span>
      {line.change ? <span className="font-mono text-[13px] font-semibold text-ink"><span aria-hidden="true">{SIGN[line.change]} </span><span className="sr-only">{CHANGE_TEXT[line.change]}: </span></span> : null}
      <code className="font-mono text-[13px] whitespace-pre text-ink">{line.text}</code>
      {marked ? <span className="sr-only"> {MARKED_LINE}</span> : null}
      {line.note ? <p id={noteId} className="mb-1 ml-10 border-l-2 border-ink-3 pl-2 text-xs whitespace-normal text-ink-2">{line.note}</p> : null}
    </li>
  );
}

export function CodeLines({ code, marked }: { code: Code; marked: number[] }) {
  return (
    <ol aria-label={CODE_LABEL} data-language={code.language} className="relative overflow-x-auto rounded-md border border-line bg-surface py-2">
      {code.lines.map((line, index) => <Line key={index} line={line} number={index + 1} marked={marked.includes(index + 1)} />)}
    </ol>
  );
}
