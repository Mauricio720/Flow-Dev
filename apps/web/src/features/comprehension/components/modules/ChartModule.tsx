import { chartShare, formatValue, originOf } from "../../chartModel";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { ORIGIN_LABEL, TOTAL_LABEL } from "../../moduleCopy";
import { EvidenceButton } from "../evidence/EvidenceButton";

type Point = ModuleOf<"chart">["points"][number];

function ChartPoint({ module, point, access }: { module: ModuleOf<"chart">; point: Point; access: ModuleAccess }) {
  const origin = originOf(access.unitsById, point.unitIds);
  return (
    <li className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 text-sm text-ink [overflow-wrap:anywhere]">{point.label}: <strong className="font-semibold tabular-nums">{formatValue(point.value, module.unit)}</strong></span>
        <EvidenceButton label={point.label} unitIds={point.unitIds} access={access} />
      </div>
      <svg aria-hidden="true" className="h-2 w-full rounded-full bg-surface">
        <rect width={`${chartShare(module, point.value)}%`} height="100%" rx="4" className="fill-sense-structure" />
      </svg>
      {origin.length ? <p className="font-mono text-xs text-ink-3 [overflow-wrap:anywhere]">{ORIGIN_LABEL}: {origin.join(", ")}</p> : null}
    </li>
  );
}

export function ChartModule({ module, access }: { module: ModuleOf<"chart">; access: ModuleAccess }) {
  const { total } = module;
  return (
    <div className="space-y-3">
      <ul aria-label={module.title} className="space-y-3">
        {module.points.map((point, index) => <ChartPoint key={index} module={module} point={point} access={access} />)}
      </ul>
      {total ? (
        <div className="flex items-center justify-between gap-2 border-t border-line pt-2 text-sm font-semibold text-ink">
          <p>{TOTAL_LABEL}: {formatValue(total.value, module.unit)}</p>
          <EvidenceButton label={TOTAL_LABEL} unitIds={total.unitIds} access={access} />
        </div>
      ) : null}
    </div>
  );
}
