"use client";

import { useState, type ReactNode } from "react";
import { useFixedAreaHeight } from "../hooks/useFixedAreaHeight";
import { useFlowPick } from "../hooks/useFlowPick";
import type { StageTab } from "../stageTabs";
import { StageBar } from "./StageBar";
import { StageSubTabs } from "./StageSubTabs";
import { StageTabList, stageTabDomId } from "./StageTabList";

export type StageFocus = { id: string; nonce: number };
type Props = { tabs: StageTab[]; current: string; canAct: boolean; banner?: ReactNode; summary?: ReactNode; headerAction?: ReactNode; barAction?: ReactNode; focus?: StageFocus | null };

const PANEL_ID = "stage-tab-panel";

export function StageTabs({ tabs, current, canAct, banner = null, summary = null, headerAction = null, barAction = null, focus = null }: Props) {
  const { ref: fixedAreaRef, style: fixedAreaStyle } = useFixedAreaHeight();
  const [wantedId, pickTab] = useFlowPick(current);
  const [seenFocus, setSeenFocus] = useState(focus?.nonce ?? 0);
  if (focus && focus.nonce !== seenFocus) {
    setSeenFocus(focus.nonce);
    pickTab(focus.id);
  }
  const active = tabs.find((tab) => tab.id === wantedId) ?? tabs[0];
  if (!active) return null;
  return (
    <div className="space-y-3" style={fixedAreaStyle}>
      <div ref={fixedAreaRef} data-testid="stage-fixed-area" className="sticky top-0 z-20 space-y-2 bg-ground py-2">{banner}<div className="flex items-start gap-2"><div className="min-w-0 flex-1"><StageTabList tabs={tabs} activeId={active.id} panelId={PANEL_ID} canAct={canAct} onPick={pickTab} /></div>{headerAction}</div><StageBar key={active.id} stage={active} action={barAction} /></div>
      {summary}
      <div id={PANEL_ID} role="tabpanel" aria-labelledby={stageTabDomId(active.id)} className="row-strike" key={active.id}>{active.subTabs ? <StageSubTabs {...active.subTabs} /> : active.panel}</div>
    </div>
  );
}
