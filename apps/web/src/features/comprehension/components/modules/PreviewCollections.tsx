import { cn } from "@/lib/utils";
import { CURRENT_ITEM } from "../../interactiveCopy";
import type { ScreenElement } from "./ScreenPreview";

type Props = { element: ScreenElement };

const CELL_SEPARATOR = "|";

const Current = () => <span className="sr-only"> ({CURRENT_ITEM})</span>;

export function PreviewTabs({ element: { label, items, value } }: Props) {
  return (
    <ul aria-label={label} className="flex w-full flex-wrap gap-x-4 border-b border-line">
      {items.map((item, index) => <li key={index} className={cn("-mb-px border-b-2 border-transparent pb-1.5 text-sm text-ink-2", item === value && "border-ink font-semibold text-ink")}>{item}{item === value ? <Current /> : null}</li>)}
    </ul>
  );
}

export function PreviewSteps({ element: { label, items, value } }: Props) {
  const current = items.indexOf(value ?? "");
  return (
    <ol aria-label={label} className="flex w-full flex-wrap gap-x-5 gap-y-2">
      {items.map((item, index) => (
        <li key={index} className={cn("flex items-center gap-1.5 text-sm text-ink-2", index === current && "font-semibold text-ink")}>
          <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full border border-ink-3", index < current && "border-ink bg-ink", index === current && "border-2 border-ink ring-2 ring-line")} />
          {item}{index === current ? <Current /> : null}
        </li>
      ))}
    </ol>
  );
}

export function PreviewTable({ element: { label, items, rows } }: Props) {
  return (
    <div className="min-w-0 grow overflow-x-auto rounded-md border border-line">
      <table aria-label={label} className="w-full border-collapse text-left text-sm">
        <thead className="bg-surface"><tr>{items.map((column, index) => <th key={index} scope="col" className="border-b border-line px-3 py-1.5 text-xs font-medium text-ink-2">{column}</th>)}</tr></thead>
        <tbody>{rows.map((row, index) => <tr key={index} className="border-b border-line last:border-b-0">{row.split(CELL_SEPARATOR).map((cell, position) => <td key={position} className="px-3 py-1.5 align-top text-ink">{cell.trim()}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
