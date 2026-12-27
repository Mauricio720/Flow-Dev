import { cn } from "@/lib/utils";
import type { TerminalEventKind } from "../executionContract";
import { EVENT_LABEL } from "../executionCopy";
import type { EventEntry } from "../sessionContract";
import { EntryMoment } from "./EntryMoment";

const COMMAND_TONE = "bg-sense-behavior-wash text-sense-behavior-ink";
const EDIT_TONE = "bg-state-ok-wash text-state-ok-ink";
const SKILL_TONE = "bg-sense-decision-wash text-sense-decision-ink";
const PROMPT_TONE = "bg-project-wash text-project-ink";
const ATTENTION_TONE = "bg-state-attention-wash text-state-attention-ink";

const EVENT_TONE: Record<TerminalEventKind, string> = { started: PROMPT_TONE, prompt: PROMPT_TONE, skill: SKILL_TONE, file_edit: EDIT_TONE, command: COMMAND_TONE, waiting: ATTENTION_TONE, attention: ATTENTION_TONE, ended: EDIT_TONE };

export function EventLine({ entry }: { entry: EventEntry }) {
  return (
    <p className="flex items-start gap-3 text-sm">
      <span className="pt-1"><EntryMoment at={entry.at} /></span>
      <span className={cn("min-w-0 rounded-md px-2.5 py-1 [overflow-wrap:anywhere]", EVENT_TONE[entry.kind])}>{EVENT_LABEL[entry.kind](entry.summary)}</span>
    </p>
  );
}
