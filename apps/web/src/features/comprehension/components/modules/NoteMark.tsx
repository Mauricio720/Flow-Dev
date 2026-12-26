import { noteMarkText } from "../../interactiveCopy";

export function NoteMark({ position }: { position: number }) {
  return (
    <span className="mt-px inline-grid size-5 shrink-0 place-items-center rounded-full bg-sense-attention-wash text-xs font-semibold tabular-nums text-sense-attention-ink ring-1 ring-sense-attention">
      <span aria-hidden="true">{position}</span><span className="sr-only">({noteMarkText(position)})</span>
    </span>
  );
}
