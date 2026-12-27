"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { useFlowPick } from "../hooks/useFlowPick";
import type { StageSubTab, StageSubTabsConfig } from "../stageBarContract";

const KEY_STEPS: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
const LIST_FRAME = "flex gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--line)]";
const TAB_FRAME = "whitespace-nowrap border-b-2 px-3 py-2 text-sm focus-visible:-outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40";
const SELECTED_TAB = "border-ink font-semibold text-ink";
const IDLE_TAB = "border-transparent font-medium text-ink-2 hover:text-ink";

function nextEnabled(items: StageSubTab[], from: number, step: number) {
  for (let offset = 1; offset <= items.length; offset += 1) {
    const candidate = items[(from + step * offset + items.length * offset) % items.length]!;
    if (!candidate.disabled) return candidate;
  }
  return items[from]!;
}

export function StageSubTabs({ items, flowId, label, focus = null }: StageSubTabsConfig) {
  const scope = useId();
  const [pickedId, pick] = useFlowPick(flowId);
  const [seenFocus, setSeenFocus] = useState(focus?.nonce ?? 0);
  if (focus && focus.nonce !== seenFocus) {
    setSeenFocus(focus.nonce);
    pick(focus.id);
  }
  const enabled = items.filter((item) => !item.disabled);
  const active = enabled.find((item) => item.id === pickedId) ?? enabled[0];
  const tabId = (id: string) => `${scope}-tab-${id}`;
  const moveFocus = (event: KeyboardEvent) => {
    const step = KEY_STEPS[event.key];
    if (!step || !active) return;
    const target = nextEnabled(items, items.indexOf(active), step);
    pick(target.id);
    document.getElementById(tabId(target.id))?.focus();
  };
  return (
    <div className="space-y-3">
      <div role="tablist" aria-label={label} onKeyDown={moveFocus} className={LIST_FRAME}>
        {items.map((item) => (
          <button key={item.id} id={tabId(item.id)} type="button" role="tab" disabled={item.disabled} aria-selected={item.id === active?.id} aria-controls={`${scope}-panel`} tabIndex={item.id === active?.id ? 0 : -1} onClick={() => pick(item.id)} className={cn(TAB_FRAME, item.id === active?.id ? SELECTED_TAB : IDLE_TAB)}>{item.label}</button>
        ))}
      </div>
      {active ? <div id={`${scope}-panel`} role="tabpanel" aria-labelledby={tabId(active.id)}>{active.panel}</div> : null}
    </div>
  );
}
