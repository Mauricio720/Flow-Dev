"use client";

import { useState } from "react";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { EVIDENCE_COLUMN, type UnitState } from "../../moduleCopy";
import { presentStates, rowStates } from "../../tableSituations";
import { StateFilter } from "./StateFilter";
import { TableRow } from "./TableRow";

export function TableModule({ module, access }: { module: ModuleOf<"table">; access: ModuleAccess }) {
  const [filter, setFilter] = useState<UnitState | "">("");
  const states = presentStates(module.rows, access.unitsById);
  const rows = module.rows.filter((row) => !filter || rowStates(row, access.unitsById).includes(filter));
  return (
    <div className="space-y-2">
      {states.length ? <StateFilter states={states} value={filter} onChange={setFilter} /> : null}
      <div className="relative overflow-x-auto rounded-md border border-line">
        <table aria-label={module.title} className="w-full border-collapse text-left text-sm">
          <thead className="bg-surface">
            <tr>
              {module.columns.map((column, index) => <th key={index} scope="col" className="border-b border-line px-3 py-2 font-medium text-ink">{column}</th>)}
              <th scope="col" className="w-10 border-b border-line"><span className="sr-only">{EVIDENCE_COLUMN}</span></th>
            </tr>
          </thead>
          <tbody>{rows.map((row) => <TableRow key={module.rows.indexOf(row)} row={row} access={access} />)}</tbody>
        </table>
      </div>
    </div>
  );
}
