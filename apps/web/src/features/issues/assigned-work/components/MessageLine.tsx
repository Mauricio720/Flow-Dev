import { cn } from "@/lib/utils";
import { renderArtifactMarkdown } from "../artifactMarkdown";
import { MARKDOWN_FRAME } from "../markdownFrame";
import type { MessageEntry } from "../sessionContract";
import { assistantLabelFor, QUEUED_LABEL, UNDELIVERED_LABEL, USER_LABEL } from "../sessionCopy";
import { EntryMoment } from "./EntryMoment";

const MINE_FRAME = "ml-auto w-fit max-w-[85%] border-project/40 bg-project-wash";
const AGENT_FRAME = "border-sense-decision/40 bg-surface";
const AGENT_TEXT = "text-ink [&_a]:text-project-ink [&_code]:text-sense-behavior-ink [&_li]:marker:text-sense-decision";

function Speaker({ entry, agent }: { entry: MessageEntry; agent: string }) {
  const mine = entry.role === "user";
  return (
    <p className="flex flex-wrap items-center gap-2">
      <i aria-hidden="true" className={cn("size-2 rounded-full", mine ? "bg-project" : "bg-sense-decision")} />
      <span className={cn("text-xs font-semibold", mine ? "text-project-ink" : "text-sense-decision-ink")}>{mine ? USER_LABEL : assistantLabelFor(agent)}</span>
      <EntryMoment at={entry.at} />
      {entry.queued && <span className="text-xs text-clarify-ink">{QUEUED_LABEL}</span>}
      {entry.undelivered && <span className="text-xs text-destructive">{UNDELIVERED_LABEL}</span>}
    </p>
  );
}

export function MessageLine({ entry, agent }: { entry: MessageEntry; agent: string }) {
  if (entry.role === "system") return <p className="rounded-lg bg-state-attention-wash px-3 py-2 text-sm italic text-state-attention-ink [overflow-wrap:anywhere]">{entry.content}</p>;
  const mine = entry.role === "user";
  return (
    <div className={cn("space-y-1.5 rounded-xl border px-3.5 py-2.5", mine ? MINE_FRAME : AGENT_FRAME)}>
      <Speaker entry={entry} agent={agent} />
      {mine ? <p className="whitespace-pre-wrap text-[15px] text-ink [overflow-wrap:anywhere]">{entry.content}</p> : <div className={cn(MARKDOWN_FRAME, AGENT_TEXT)} dangerouslySetInnerHTML={{ __html: renderArtifactMarkdown(entry.content) }} />}
    </div>
  );
}
