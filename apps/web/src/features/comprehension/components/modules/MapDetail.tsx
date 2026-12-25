import { CONNECTIONS_LABEL, MAP_HINT } from "../../interactiveCopy";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { selectedEdges, type Selection } from "../../mapSelection";
import { EvidenceButton } from "../evidence/EvidenceButton";
import { ConnectionList } from "./ConnectionList";
import { SENSE_LABEL } from "../../senseTokens";

type Props = { module: ModuleOf<"map">; selection: Selection; access: ModuleAccess; onSelect: (selection: Selection) => void };

export function MapDetail({ module, selection, access, onSelect }: Props) {
  const node = selection?.kind === "node" ? module.nodes.find((item) => item.id === selection.id) : undefined;
  return (
    <div aria-live="polite" className="space-y-2 border-t border-line pt-3">
      {node ? (
        <div className="space-y-1">
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">{node.label}<span className="text-xs font-normal text-ink-2">{SENSE_LABEL[node.sense]}</span><EvidenceButton label={node.label} unitIds={node.unitIds} access={access} /></p>
          <p className="max-w-[65ch] text-sm text-ink-2 [overflow-wrap:anywhere]">{node.detail}</p>
        </div>
      ) : null}
      {selection ? (
        <ConnectionList module={module} label={CONNECTIONS_LABEL} indexes={[...selectedEdges(module, selection)]} access={access} selected={selection.kind === "edge" ? selection.index : null} onSelect={(index) => onSelect({ kind: "edge", index })} />
      ) : <p className="text-sm text-ink-3">{MAP_HINT}</p>}
    </div>
  );
}
