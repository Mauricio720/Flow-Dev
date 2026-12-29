"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDownIcon, ChevronUpIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import type { AutomationView } from "../automationContract";
import { AUTOMATION_MORE_LABEL, AUTOMATION_PR_LINK_LABEL, AUTOMATION_REGION_LABEL, roundText } from "../automationCopy";
import { automationHeadline, isAutomationActive } from "../automationModel";
import { AutomationMainActions, AutomationOtherActions, type AutomationHandlers } from "./AutomationActions";
import { AutomationEventList } from "./AutomationEventList";

type Props = AutomationHandlers & { automation: AutomationView; reader: boolean; busy: boolean; failure: string | null; waitNote?: string | null; editAction?: ReactNode };

const NOTE = "text-xs leading-snug text-ink-2 [overflow-wrap:anywhere]";

function AutomationStatus({ automation, waitNote }: Pick<Props, "automation" | "waitNote">) {
  return (
    <div aria-live="polite" aria-atomic="true" className="min-w-0 flex-1 basis-48 space-y-0.5">
      <p className="text-sm font-semibold leading-snug text-ink">
        <span>{automationHeadline(automation)}</span>
        {automation.round !== null && automation.state !== "completed" ? <span className="font-normal text-ink-2"> · {roundText(automation.round)}</span> : null}
      </p>
      {automation.pause ? <p className={NOTE}>{automation.pause.reason}</p> : null}
      {waitNote ? <p className={NOTE}>{waitNote}</p> : null}
      {automation.state === "completed" && automation.prUrl ? <a href={automation.prUrl} target="_blank" rel="noreferrer" className="text-sm text-primary underline">{AUTOMATION_PR_LINK_LABEL}</a> : null}
    </div>
  );
}

function MoreToggle({ open, contentId, onToggle }: { open: boolean; contentId: string; onToggle: () => void }) {
  const Icon = open ? ChevronUpIcon : ChevronDownIcon;
  return <Button type="button" size="sm" variant="ghost" aria-expanded={open} aria-controls={contentId} onClick={onToggle}>{AUTOMATION_MORE_LABEL}<Icon aria-hidden="true" /></Button>;
}

export function AutomationBanner(props: Props) {
  const { automation, reader, failure, waitNote } = props;
  const [open, setOpen] = useState(false);
  const contentId = useId();
  if (automation.state === "cancelled") return null;
  const operable = !reader && isAutomationActive(automation);
  const expandable = operable || automation.events.length > 0;
  return (
    <section aria-label={AUTOMATION_REGION_LABEL} className="flex w-full flex-col gap-2 rounded-lg border border-line bg-raised px-3 py-1.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <AutomationStatus automation={automation} waitNote={waitNote} />
        <div className="flex flex-wrap items-center gap-2 empty:hidden">
          {operable ? <AutomationMainActions {...props} /> : null}
          {expandable ? <MoreToggle open={open} contentId={contentId} onToggle={() => setOpen(!open)} /> : null}
        </div>
      </div>
      <div id={contentId} hidden={!open || !expandable} className="space-y-2 pb-1">
        {operable && open ? <AutomationOtherActions {...props} /> : null}
        {open ? <AutomationEventList events={automation.events} /> : null}
      </div>
      {failure ? <p role="alert" className="text-sm text-destructive">{failure}</p> : null}
    </section>
  );
}
