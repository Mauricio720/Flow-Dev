"use client";

import type { KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { DOCUMENT_MODES_LABEL, DOCUMENT_MODE_LABEL } from "../documentReadingCopy";
import { DOCUMENT_MODES, type DocumentMode } from "../documentReadingModel";

type Props = { scopeId: string; mode: DocumentMode | null; onPick: (mode: DocumentMode) => void };

const KEY_STEPS: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
const TAB_FRAME = "rounded-sm px-3 py-1 text-sm";
const SELECTED_TAB = "bg-raised font-semibold text-ink ring-1 ring-line";
const IDLE_TAB = "font-medium text-ink-2 hover:bg-ink/5 hover:text-ink";

export const documentTabId = (scopeId: string, mode: DocumentMode) => `${scopeId}-tab-${mode}`;
export const documentPanelId = (scopeId: string) => `${scopeId}-panel`;

export function DocumentModeTabs({ scopeId, mode, onPick }: Props) {
  const focusable = mode ?? DOCUMENT_MODES[0];
  const move = (event: KeyboardEvent) => {
    const step = KEY_STEPS[event.key];
    if (!step) return;
    const target = DOCUMENT_MODES[(DOCUMENT_MODES.indexOf(focusable) + step + DOCUMENT_MODES.length) % DOCUMENT_MODES.length]!;
    onPick(target);
    document.getElementById(documentTabId(scopeId, target))?.focus();
  };
  return (
    <div role="tablist" aria-label={DOCUMENT_MODES_LABEL} onKeyDown={move} className="inline-flex gap-1 rounded-md border border-line bg-surface p-1">
      {DOCUMENT_MODES.map((item) => (
        <button key={item} id={documentTabId(scopeId, item)} type="button" role="tab" aria-selected={item === mode} aria-controls={documentPanelId(scopeId)} tabIndex={item === focusable ? 0 : -1} onClick={() => onPick(item)} className={cn(TAB_FRAME, item === mode ? SELECTED_TAB : IDLE_TAB)}>{DOCUMENT_MODE_LABEL[item]}</button>
      ))}
    </div>
  );
}
