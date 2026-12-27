import type { AutomationEventView } from "../automationContract";
import { AUTOMATION_EVENTS_LABEL } from "../automationCopy";
import { automationEventText } from "../automationEventCopy";

export function AutomationEventList({ events }: { events: AutomationEventView[] }) {
  if (events.length === 0) return null;
  return (
    <div className="space-y-1 text-xs text-ink-2">
      <p className="text-ink-3">{AUTOMATION_EVENTS_LABEL}</p>
      <ul aria-label={AUTOMATION_EVENTS_LABEL} className="max-h-32 space-y-1 overflow-y-auto [overflow-wrap:anywhere]">
        {events.map((event, index) => <li key={`${event.createdAt}:${index}`}>{automationEventText(event)}</li>)}
      </ul>
    </div>
  );
}
