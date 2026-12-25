import { ASPECTS_LABEL } from "../../interactiveCopy";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { EvidenceButton } from "../evidence/EvidenceButton";

export type Aspect = ModuleOf<"code">["aspects"][number];

type Props = { aspects: Aspect[]; selected: string | null; access: ModuleAccess; onSelect: (id: string | null) => void };

export function AspectPicker({ aspects, selected, access, onSelect }: Props) {
  if (!aspects.length) return null;
  const aspect = aspects.find((item) => item.id === selected);
  return (
    <div className="space-y-2">
      <div role="group" aria-label={ASPECTS_LABEL} className="flex flex-wrap gap-2">
        {aspects.map((item) => (
          <button key={item.id} type="button" aria-pressed={item.id === selected} onClick={() => onSelect(item.id === selected ? null : item.id)} className="rounded-full border border-line px-3 py-1 text-sm text-ink-2 aria-pressed:border-2 aria-pressed:border-ink aria-pressed:font-semibold aria-pressed:text-ink">{item.label}</button>
        ))}
      </div>
      <div aria-live="polite">
        {aspect ? <p className="max-w-[65ch] text-sm text-ink-2 [overflow-wrap:anywhere]">{aspect.explanation} <EvidenceButton label={aspect.label} unitIds={aspect.unitIds} access={access} /></p> : null}
      </div>
    </div>
  );
}
