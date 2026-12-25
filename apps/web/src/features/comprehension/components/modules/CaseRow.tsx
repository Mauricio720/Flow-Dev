import type { CaseEntry } from "../../caseModel";
import type { ModuleAccess } from "../../moduleContract";
import { CaseDetail } from "./CaseDetail";
import { StateBadge } from "./StateBadge";

type Props = { entry: CaseEntry; open: boolean; access: ModuleAccess; onToggle: () => void };

export function CaseRow({ entry, open, access, onToggle }: Props) {
  return (
    <li data-open={open || undefined} className="space-y-2 rounded-md border border-line p-2 data-open:border-ink-3">
      <button type="button" aria-expanded={open} onClick={onToggle} className="flex w-full flex-wrap items-center gap-2 text-left text-sm text-ink">
        <StateBadge unit={access.unitsById.get(entry.item.mainUnitId)} />
        <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{entry.item.title}</span>
      </button>
      {open ? <CaseDetail entry={entry} access={access} /> : null}
    </li>
  );
}
