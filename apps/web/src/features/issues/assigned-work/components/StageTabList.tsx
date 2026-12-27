"use client";

import type { KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { READER_TAB_STATE_LABELS, STAGE_TAB_STATE_LABELS, type StageTab, type StageTabState } from "../stageTabs";
import { stageToneOf } from "../stageTone";
import { useRevealedTab } from "../hooks/useRevealedTab";
import { StageStop } from "./StageStop";

type Props = { tabs: StageTab[]; activeId: string; panelId: string; canAct: boolean; onPick: (id: string) => void };

const KEY_STEPS: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
const STATE_INK: Record<StageTabState, string> = { done: "text-state-ok-ink", current: "text-ink", failed: "text-destructive", pending: "text-ink-3", yours: "text-clarify-ink" };
const LIST_FRAME = "relative grid auto-cols-[minmax(max-content,1fr)] grid-flow-col gap-2 overflow-x-auto rounded-xl border border-line bg-surface p-2 lg:flex lg:flex-wrap";
const TAB_FRAME = "relative flex min-w-[148px] items-center gap-2.5 rounded-lg border px-3.5 pt-2.5 pb-3 text-left whitespace-nowrap transition-colors focus-visible:-outline-offset-2 sm:min-w-0";
const SELECTED_TAB = "bg-raised shadow-raised";
const IDLE_TAB = "border-transparent hover:bg-ink/5";
const STAGE_MARK = "absolute inset-x-3.5 bottom-0 h-0.5 rounded-full";
const STATELESS_INK = "text-ink-3";

export const stageTabDomId = (id: string) => `stage-tab-${id}`;

const captionOf = (tab: StageTab, captions: Record<StageTabState, string>) => (tab.state === null ? tab.caption ?? tab.bar.headline : captions[tab.state]);
const inkOf = (tab: StageTab) => (tab.state === null ? STATELESS_INK : STATE_INK[tab.state]);

export function StageTabList({ tabs, activeId, panelId, canAct, onPick }: Props) {
  const captions = canAct ? STAGE_TAB_STATE_LABELS : READER_TAB_STATE_LABELS;
  const list = useRevealedTab(stageTabDomId(activeId), tabs.length);
  const moveFocus = (event: KeyboardEvent) => {
    const step = KEY_STEPS[event.key];
    if (!step) return;
    const position = tabs.findIndex((tab) => tab.id === activeId);
    const target = tabs[(position + step + tabs.length) % tabs.length]!;
    onPick(target.id);
    document.getElementById(stageTabDomId(target.id))?.focus();
  };
  return (
    <div ref={list} role="tablist" aria-label="Etapas do trabalho" onKeyDown={moveFocus} className={LIST_FRAME}>
      {tabs.map((tab) => {
        const selected = tab.id === activeId;
        const tone = stageToneOf(tab.id);
        return (
          <button key={tab.id} id={stageTabDomId(tab.id)} type="button" role="tab" aria-selected={selected} aria-controls={panelId} tabIndex={selected ? 0 : -1} onClick={() => onPick(tab.id)} className={cn(TAB_FRAME, selected ? cn(SELECTED_TAB, tone.frame) : IDLE_TAB)}>
            {tab.state === null ? null : <StageStop state={tab.state} />}
            <span className="flex flex-col gap-1">
              <span className={cn("block text-sm leading-snug", selected ? cn("font-semibold", tone.ink) : "font-medium text-ink-2")}>{tab.label}</span>
              <span className={cn("block text-xs", inkOf(tab))}>{captionOf(tab, captions)}</span>
            </span>
            <span aria-hidden="true" className={cn(STAGE_MARK, tone.mark)} />
          </button>
        );
      })}
    </div>
  );
}
