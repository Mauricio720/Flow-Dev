import { ALL_CONNECTIONS_LABEL, connectionText, NO_CONNECTIONS } from "../../interactiveCopy";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { nodeLabel } from "../../mapSelection";
import { EvidenceButton } from "../evidence/EvidenceButton";

type Props = { module: ModuleOf<"map">; indexes: number[]; access: ModuleAccess; label?: string; selected: number | null; onSelect: (index: number) => void };

export function ConnectionList({ module, indexes, access, label = ALL_CONNECTIONS_LABEL, selected, onSelect }: Props) {
  if (!indexes.length) return <p className="text-sm text-ink-3">{NO_CONNECTIONS}</p>;
  return (
    <ul aria-label={label} className="space-y-1">
      {indexes.map((index) => {
        const edge = module.edges[index]!;
        const text = connectionText(nodeLabel(module, edge.from), nodeLabel(module, edge.to), edge.label, edge.conditional);
        return (
          <li key={index} className="flex items-center gap-1">
            <button type="button" aria-pressed={selected === index} onClick={() => onSelect(index)} className="rounded-md px-2 py-1 text-left text-sm text-ink-2 hover:bg-accent aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:underline [overflow-wrap:anywhere]">{text}</button>
            <EvidenceButton label={text} unitIds={edge.unitIds} access={access} />
          </li>
        );
      })}
    </ul>
  );
}
