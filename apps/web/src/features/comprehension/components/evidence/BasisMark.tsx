import type { UnitV2 } from "@flow-dev/api";
import { BASIS_LABEL } from "../../experienceCopy";

export function BasisMark({ units }: { units: UnitV2[] }) {
  const bases = [...new Set(units.map((unit) => unit.basis))].filter((basis) => basis !== "explicit");
  return bases.map((basis) => <span key={basis} className="rounded-full border border-dashed border-ink-3 px-2 text-xs font-normal text-ink-2">{BASIS_LABEL[basis]}</span>);
}
