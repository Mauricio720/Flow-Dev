"use client";

import { useState } from "react";
import { caseEntries, caseOptions, filterCases, type CaseFilter } from "../../caseModel";
import { CASES_LABEL, casesCountText } from "../../interactiveCopy";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { CaseFilters } from "./CaseFilters";
import { CaseRow } from "./CaseRow";

export function CasesModule({ module, access }: { module: ModuleOf<"cases">; access: ModuleAccess }) {
  const [filter, setFilter] = useState<CaseFilter>({ severity: "", state: "" });
  const [openId, setOpenId] = useState<string | null>(null);
  const entries = caseEntries(module.items, access.unitsById);
  const shown = filterCases(entries, filter);
  return (
    <div className="min-w-0 space-y-3">
      <CaseFilters {...caseOptions(entries)} filter={filter} onChange={setFilter} />
      <p aria-live="polite" className="text-xs text-ink-3">{casesCountText(shown.length, entries.length)}</p>
      <ul aria-label={CASES_LABEL} className="space-y-2">
        {shown.map((entry) => <CaseRow key={entry.item.id} entry={entry} open={entry.item.id === openId} access={access} onToggle={() => setOpenId(entry.item.id === openId ? null : entry.item.id)} />)}
      </ul>
    </div>
  );
}
