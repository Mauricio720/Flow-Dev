"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { CheckIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { QUESTION_TABS_LABEL, TAB_ANSWERED_NOTE, TAB_PENDING_NOTE, questionTabTitle } from "../questionTabsCopy";
import { wrapTabIndex } from "../questionTabsModel";
import type { QuestionItem } from "../sessionContract";

type Props = { idPrefix: string; questions: QuestionItem[]; selected: number; onSelect: (index: number) => void; answeredAt?: (index: number) => boolean };

const KEY_STEPS: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
const TAB_FRAME = "inline-flex h-8 max-w-[14rem] shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs transition-colors focus-visible:-outline-offset-2";
const SELECTED_TAB = "bg-raised font-semibold text-ink shadow-raised ring-1 ring-line";
const IDLE_TAB = "font-medium text-ink-2 hover:bg-ink/5";

export const questionTabId = (idPrefix: string, index: number) => `${idPrefix}-tab-${index}`;
export const questionPanelId = (idPrefix: string) => `${idPrefix}-panel`;

function TabStatusMark({ answered }: { answered: boolean }) {
  if (answered) return <CheckIcon size={12} aria-hidden className="shrink-0 text-clarify-ink" />;
  return <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-clarify" />;
}

function tabName(question: QuestionItem, index: number, answeredAt?: (index: number) => boolean) {
  const title = questionTabTitle(question, index);
  if (!answeredAt) return title;
  return `${title}, ${answeredAt(index) ? TAB_ANSWERED_NOTE : TAB_PENDING_NOTE}`;
}

export function QuestionTabs({ idPrefix, questions, selected, onSelect, answeredAt }: Props) {
  const move = (event: KeyboardEvent) => {
    const step = KEY_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const target = wrapTabIndex(selected + step, questions.length);
    onSelect(target);
    document.getElementById(questionTabId(idPrefix, target))?.focus();
  };
  return (
    <div role="tablist" aria-label={QUESTION_TABS_LABEL} onKeyDown={move} className="flex shrink-0 gap-1 overflow-x-auto rounded-lg border border-line bg-surface p-1">
      {questions.map((question, index) => (
        <button key={`${idPrefix}-${index}`} id={questionTabId(idPrefix, index)} type="button" role="tab" aria-selected={index === selected} aria-controls={questionPanelId(idPrefix)} tabIndex={index === selected ? 0 : -1} aria-label={tabName(question, index, answeredAt)} onClick={() => onSelect(index)} className={cn(TAB_FRAME, index === selected ? SELECTED_TAB : IDLE_TAB)}>
          {answeredAt && <TabStatusMark answered={answeredAt(index)} />}
          <span className="truncate">{questionTabTitle(question, index)}</span>
        </button>
      ))}
    </div>
  );
}

const SCROLL_AREA = "min-h-0 flex-1 overflow-y-auto overscroll-contain px-0.5";

type ViewProps = Props & { children: ReactNode };

export function QuestionTabbedView({ children, ...tabs }: ViewProps) {
  if (tabs.questions.length < 2) return <div className={SCROLL_AREA}>{children}</div>;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <QuestionTabs {...tabs} />
      <div id={questionPanelId(tabs.idPrefix)} role="tabpanel" aria-labelledby={questionTabId(tabs.idPrefix, tabs.selected)} className={SCROLL_AREA}>{children}</div>
    </div>
  );
}
