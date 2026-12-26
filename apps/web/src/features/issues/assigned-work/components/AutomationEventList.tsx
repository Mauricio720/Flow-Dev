import type { AutomationEventView } from "../automationContract";
import { AUTOMATION_EVENTS_LABEL } from "../automationCopy";
import { automationEventText } from "../automationEventCopy";

export function AutomationEventList({ events }: { events: AutomationEventView[] }) {
  if (events.length === 0) return null;
  return (
    <details className="text-xs text-ink-2">
      <summary className="cursor-pointer text-ink-3">{AUTOMATION_EVENTS_LABEL} ({events.length})</summary>
      <ul className="mt-1 max-h-32 space-y-1 overflow-y-auto [overflow-wrap:anywhere]">
        {events.map((event, index) => <li key={`${event.createdAt}:${index}`}>{automationEventText(event)}</li>)}
      </ul>
    </details>
  );
}
