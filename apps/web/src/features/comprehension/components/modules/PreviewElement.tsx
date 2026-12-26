import { CheckIcon, ChevronDownIcon, ChevronRightIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { CHECKED, goToText, UNCHECKED } from "../../interactiveCopy";
import { PreviewSteps, PreviewTable, PreviewTabs } from "./PreviewCollections";
import type { ScreenElement } from "./ScreenPreview";

type Props = { element: ScreenElement; target: string | undefined; onOpen: (screenId: string) => void };

const TONE_CLASS: Record<ScreenElement["tone"], string> = {
  neutral: "border-line bg-surface text-ink-2",
  success: "border-sense-behavior bg-sense-behavior-wash text-sense-behavior-ink",
  attention: "border-sense-attention bg-sense-attention-wash text-sense-attention-ink",
  danger: "border-sense-constraint bg-sense-constraint-wash text-sense-constraint-ink",
};
const WRAP = "[overflow-wrap:anywhere]";
const BUTTON_FRAME = "inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-left text-sm font-medium";

function Action({ element, target, onOpen }: Props) {
  const { kind, label, active, goTo } = element;
  const look = kind === "link" ? "inline-flex items-center gap-1 text-left text-sm text-ink underline" : cn(BUTTON_FRAME, active ? "border-ink bg-ink text-ground" : "border-ink-3 text-ink");
  if (!goTo || !target) return <span className={cn(look, WRAP)}>{label}</span>;
  return <button type="button" title={goToText(target)} onClick={() => onOpen(goTo)} className={cn(look, WRAP, "hover:opacity-80")}>{label}<ChevronRightIcon aria-hidden="true" /></button>;
}

function Field({ element: { kind, label, value } }: Pick<Props, "element">) {
  return (
    <div className="min-w-0 grow space-y-1">
      <p className={cn("text-xs text-ink-2", WRAP)}>{label}</p>
      <p className={cn("flex min-h-9 items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 py-1.5 text-sm text-ink", WRAP)}>{value ?? ""}{kind === "select" ? <ChevronDownIcon aria-hidden="true" className="shrink-0 text-ink-3" /> : null}</p>
    </div>
  );
}

function Checkbox({ element: { label, active } }: Pick<Props, "element">) {
  return (
    <p className="flex items-start gap-2 text-sm text-ink">
      <span aria-hidden="true" className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded-sm border border-ink-3", active && "border-ink bg-ink text-ground")}>{active ? <CheckIcon size={12} /> : null}</span>
      <span className={WRAP}>{label}<span className="sr-only"> ({active ? CHECKED : UNCHECKED})</span></span>
    </p>
  );
}

function List({ element: { label, items } }: Pick<Props, "element">) {
  return (
    <div className="min-w-0 grow space-y-1">
      <p className={cn("text-xs text-ink-2", WRAP)}>{label}</p>
      <ul className="divide-y divide-line rounded-md border border-line">{items.map((item, index) => <li key={index} className={cn("px-3 py-1.5 text-sm text-ink", WRAP)}>{item}</li>)}</ul>
    </div>
  );
}

export function PreviewElement(props: Props) {
  const { element } = props;
  const { kind, label, value, tone } = element;
  if (kind === "button" || kind === "link") return <Action {...props} />;
  if (kind === "field" || kind === "select") return <Field element={element} />;
  if (kind === "checkbox") return <Checkbox element={element} />;
  if (kind === "list") return <List element={element} />;
  if (kind === "table") return <PreviewTable element={element} />;
  if (kind === "tabs") return <PreviewTabs element={element} />;
  if (kind === "steps") return <PreviewSteps element={element} />;
  if (kind === "status") return <span className={cn("rounded-full border px-2.5 py-0.5 text-xs", TONE_CLASS[tone], WRAP)}>{label}</span>;
  if (kind === "notice") return <p className={cn("min-w-0 grow rounded-md border px-3 py-2 text-sm", TONE_CLASS[tone], WRAP)}>{label}{value ? <span className="block text-xs">{value}</span> : null}</p>;
  if (kind === "heading") return <p className={cn("text-base font-semibold text-ink", WRAP)}>{label}</p>;
  return <p className={cn("text-sm text-ink-2", WRAP)}>{label}{value ? <span className="text-ink">: {value}</span> : null}</p>;
}
