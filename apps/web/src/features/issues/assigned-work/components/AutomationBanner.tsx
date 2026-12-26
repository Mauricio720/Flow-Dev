import type { ReactNode } from "react";
import type { AutomationView } from "../automationContract";
import { AUTOMATION_PR_LINK_LABEL, AUTOMATION_REGION_LABEL, roundText } from "../automationCopy";
import { automationHeadline, isAutomationActive } from "../automationModel";
import { AutomationActions, type AutomationHandlers } from "./AutomationActions";
import { AutomationEventList } from "./AutomationEventList";

type Props = AutomationHandlers & { automation: AutomationView; reader: boolean; busy: boolean; failure: string | null; editAction?: ReactNode };

function AutomationStatus({ automation }: { automation: AutomationView }) {
  return (
    <div aria-live="polite" aria-atomic="true" className="space-y-1">
      <p className="text-sm font-semibold text-ink">
        <span>{automationHeadline(automation)}</span>
        {automation.round !== null && automation.state !== "completed" ? <span className="font-normal text-ink-2"> · {roundText(automation.round)}</span> : null}
      </p>
      {automation.pause ? <p className="text-sm text-ink-2 [overflow-wrap:anywhere]">{automation.pause.reason}</p> : null}
      {automation.state === "completed" && automation.prUrl ? <a href={automation.prUrl} target="_blank" rel="noreferrer" className="text-sm text-primary underline">{AUTOMATION_PR_LINK_LABEL}</a> : null}
    </div>
  );
}

export function AutomationBanner(props: Props) {
  const { automation, reader, failure } = props;
  if (automation.state === "cancelled") return null;
  return (
    <section aria-label={AUTOMATION_REGION_LABEL} className="w-full space-y-2 rounded-lg border border-line bg-raised px-3 py-2">
      <AutomationStatus automation={automation} />
      {!reader && isAutomationActive(automation) ? <AutomationActions {...props} /> : null}
      <AutomationEventList events={automation.events} />
      {failure ? <p role="alert" className="text-sm text-destructive">{failure}</p> : null}
    </section>
  );
}
