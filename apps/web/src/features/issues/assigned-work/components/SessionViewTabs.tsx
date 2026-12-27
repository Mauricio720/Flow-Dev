"use client";

import type { KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { QUESTION_WAITING_LABEL, SESSION_VIEWS, SESSION_VIEWS_LABEL, SESSION_VIEW_LABEL, type SessionView } from "../sessionWorkspaceCopy";

type Props = { view: SessionView; awaiting: boolean; onPick: (view: SessionView) => void };

const ARROW_KEYS = ["ArrowRight", "ArrowLeft"];
const TAB_FRAME = "flex min-h-10 flex-1 items-center justify-center gap-2 border-b-2 px-3 text-sm focus-visible:-outline-offset-2";
const SELECTED_TAB = "border-ink font-semibold text-ink";
const IDLE_TAB = "border-transparent font-medium text-ink-2";

export const sessionViewTabId = (view: SessionView) => `session-view-tab-${view}`;
export const sessionViewPanelId = (view: SessionView) => `session-view-panel-${view}`;

export function SessionViewTabs({ view, awaiting, onPick }: Props) {
  const move = (event: KeyboardEvent) => {
    if (!ARROW_KEYS.includes(event.key)) return;
    const target = SESSION_VIEWS.find((item) => item !== view)!;
    onPick(target);
    document.getElementById(sessionViewTabId(target))?.focus();
  };
  return (
    <div role="tablist" aria-label={SESSION_VIEWS_LABEL} onKeyDown={move} className="flex shrink-0 border-b border-line lg:hidden">
      {SESSION_VIEWS.map((item) => (
        <button key={item} id={sessionViewTabId(item)} type="button" role="tab" aria-selected={item === view} aria-controls={sessionViewPanelId(item)} tabIndex={item === view ? 0 : -1} onClick={() => onPick(item)} className={cn(TAB_FRAME, item === view ? SELECTED_TAB : IDLE_TAB)}>
          {SESSION_VIEW_LABEL[item]}
          {item === "conversation" && awaiting && view !== item ? <span className="rounded-full bg-clarify-wash px-2 py-0.5 text-xs font-medium text-clarify-ink">{QUESTION_WAITING_LABEL}</span> : null}
        </button>
      ))}
    </div>
  );
}
