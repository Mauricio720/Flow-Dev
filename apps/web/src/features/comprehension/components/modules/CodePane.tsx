import { useId } from "react";
import { CheckIcon, XIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { VERDICT_LABEL } from "../../experienceCopy";
import { ILLUSTRATIVE_EXAMPLE } from "../../interactiveCopy";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { SENSE_CLASS } from "../../senseTokens";
import { EvidenceButton } from "../evidence/EvidenceButton";
import { CodeLines } from "./CodeLines";

type Pane = ModuleOf<"code">["pane"];
type Props = { pane: Pane; literal: boolean; marked: number[]; access: ModuleAccess };

const VERDICT_STYLE = {
  right: { sense: SENSE_CLASS.behavior, Icon: CheckIcon },
  wrong: { sense: SENSE_CLASS.constraint, Icon: XIcon },
  neutral: { sense: SENSE_CLASS.source, Icon: null },
};

export function CodePane({ pane, literal, marked, access }: Props) {
  const titleId = useId();
  const { sense, Icon } = VERDICT_STYLE[pane.verdict];
  return (
    <section aria-labelledby={titleId} className={cn("min-w-0 space-y-2 rounded-lg border p-3", sense.stroke)}>
      {pane.verdict === "neutral" ? null : <p className={cn("flex w-fit items-center gap-1 rounded-full px-2 text-xs font-semibold", sense.ink, sense.wash)}>{Icon ? <Icon size={14} /> : null}{VERDICT_LABEL[pane.verdict]}</p>}
      <p className="flex items-center justify-between gap-2"><span id={titleId} className="text-sm font-semibold text-ink [overflow-wrap:anywhere]">{pane.title}</span><EvidenceButton label={pane.title} unitIds={pane.unitIds} access={access} /></p>
      {pane.body ? <p className="max-w-[65ch] text-sm whitespace-pre-line text-ink-2 [overflow-wrap:anywhere]">{pane.body}</p> : null}
      {pane.code?.lines.length ? (
        <>
          {literal ? null : <p className="text-xs text-ink-3">{ILLUSTRATIVE_EXAMPLE}</p>}
          <CodeLines code={pane.code} marked={marked} />
        </>
      ) : null}
    </section>
  );
}
