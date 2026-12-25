import type { ExperienceReportV2 } from "@flow-dev/api";
import { UNREAD_LABEL, UNREAD_REASON_TEXT } from "../../comprehensionCopy";
import { LimitGroup } from "./LimitGroup";

export function UnreadReferences({ unread }: { unread: ExperienceReportV2["unread"] }) {
  if (!unread.length) return null;
  return (
    <LimitGroup label={UNREAD_LABEL}>
      {unread.map((item, index) => <li key={`${item.path}-${index}`}><span className="font-mono text-xs [overflow-wrap:anywhere]">{item.path}</span>: {UNREAD_REASON_TEXT[item.reason] ?? item.reason}</li>)}
    </LimitGroup>
  );
}
