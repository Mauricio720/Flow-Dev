import type { Sense } from "@flow-dev/api";
import { cn } from "@/lib/utils";
import { SENSE_CLASS, SENSE_LABEL } from "../../senseTokens";

export function SenseLegend({ senses }: { senses: Sense[] }) {
  const present = [...new Set(senses)];
  if (!present.length) return null;
  return (
    <ul aria-label="Significados" className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
      {present.map((sense) => <li key={sense} className="flex items-center gap-1.5"><span aria-hidden="true" className={cn("size-2 rounded-full border", SENSE_CLASS[sense].stroke, SENSE_CLASS[sense].wash)} />{SENSE_LABEL[sense]}</li>)}
    </ul>
  );
}
