import type { ExperienceReportV2 } from "@flow-dev/api";
import { DISCARD_REASON_TEXT, DISCARDED_MODULES_LABEL } from "../../limitsCopy";
import { LimitGroup } from "./LimitGroup";

export function DiscardedModules({ modules }: { modules: ExperienceReportV2["discardedModules"] }) {
  if (!modules.length) return null;
  return (
    <LimitGroup label={DISCARDED_MODULES_LABEL}>
      {modules.map((module, index) => (
        <li key={index} className="[overflow-wrap:anywhere]"><span className="font-medium text-ink">{module.title}</span>: {DISCARD_REASON_TEXT[module.reason] ?? module.reason}</li>
      ))}
    </LimitGroup>
  );
}
