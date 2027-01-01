"use client";

import type { RefObject } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { IssueConversation } from "@/features/issues/issue-composer";
import { OPERATION_LABELS } from "@/features/issues/map-targets/targetCopy";
import type { Project } from "@/lib/projects/contract";
import { CREATE_ISSUE, ISSUE_PANEL_HINT, ISSUE_TARGET_LABEL } from "./adjustCopy";
import type { IssueOrigin } from "./issueOrigin";

type Props = { project: Project; start: { text: string; origin: IssueOrigin | null } | null; returnPath: string; returnFocus: RefObject<HTMLButtonElement | null>; onClose: () => void; onStarted: () => void };

function OriginLine({ origin }: { origin: IssueOrigin }) {
  return <p className="text-sm text-ink-2 [overflow-wrap:anywhere]">{ISSUE_TARGET_LABEL} <span className="font-medium text-ink">{origin.name} · {OPERATION_LABELS[origin.operation]}</span></p>;
}

export function IssuePanel({ project, start, returnPath, returnFocus, onClose, onStarted }: Props) {
  function restoreFocus(event: Event) {
    event.preventDefault();
    returnFocus.current?.focus();
  }
  return (
    <Sheet open={start !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent side="right" className="w-full gap-0 bg-ground sm:max-w-3xl" onInteractOutside={(event) => event.preventDefault()} onCloseAutoFocus={restoreFocus}>
        <SheetHeader className="border-b border-line pr-14">
          <SheetTitle>{CREATE_ISSUE}</SheetTitle>
          <SheetDescription>{ISSUE_PANEL_HINT}</SheetDescription>
          {start?.origin && <OriginLine origin={start.origin} />}
        </SheetHeader>
        <IssueConversation project={project} initialText={start?.text ?? ""} mapOrigin={start?.origin ? { kind: start.origin.kind, itemId: start.origin.itemId } : undefined} returnPath={returnPath} onStarted={onStarted} />
      </SheetContent>
    </Sheet>
  );
}
