import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { NOT_INFORMED } from "../../moduleCopy";
import { stateUnitIds } from "../../tableSituations";
import { EvidenceButton } from "../evidence/EvidenceButton";
import { StateBadge } from "./StateBadge";

type Row = ModuleOf<"table">["rows"][number];

function Cell({ cell, access }: { cell: Row["cells"][number]; access: ModuleAccess }) {
  return (
    <td className="px-3 py-2 align-top text-ink-2">
      {cell.stateUnitId ? <StateBadge unit={access.unitsById.get(cell.stateUnitId)} /> : null}
      {cell.text || (cell.stateUnitId ? null : NOT_INFORMED)}
    </td>
  );
}

export function TableRow({ row, access }: { row: Row; access: ModuleAccess }) {
  const label = row.cells[0]?.text || NOT_INFORMED;
  return (
    <tr className="border-b border-line last:border-b-0">
      {row.cells.map((cell, index) => <Cell key={index} cell={cell} access={access} />)}
      <td className="px-1 py-1 text-right align-top"><EvidenceButton label={label} unitIds={[...row.unitIds, ...stateUnitIds(row)]} access={access} /></td>
    </tr>
  );
}
