"use client";

import type { RefObject } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { IssueConversation } from "@/features/issues/issue-composer";
import type { Project } from "@/lib/projects/contract";
import { CREATE_ISSUE, ISSUE_PANEL_HINT } from "./adjustCopy";

type Props = { project: Project; text: string | null; returnPath: string; returnFocus: RefObject<HTMLButtonElement | null>; onClose: () => void; onStarted: () => void };

export function IssuePanel({ project, text, returnPath, returnFocus, onClose, onStarted }: Props) {
  function restoreFocus(event: Event) {
    event.preventDefault();
    returnFocus.current?.focus();
  }
  return (
    <Sheet open={text !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent side="right" className="w-full gap-0 bg-ground sm:max-w-3xl" onInteractOutside={(event) => event.preventDefault()} onCloseAutoFocus={restoreFocus}>
        <SheetHeader className="border-b border-line pr-14">
          <SheetTitle>{CREATE_ISSUE}</SheetTitle>
          <SheetDescription>{ISSUE_PANEL_HINT}</SheetDescription>
        </SheetHeader>
        <IssueConversation project={project} initialText={text ?? ""} returnPath={returnPath} onStarted={onStarted} />
      </SheetContent>
    </Sheet>
  );
}
