"use client";

import { useRef, type ReactNode, type RefObject } from "react";
import { XIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useDialogFocus } from "@/hooks/useDialogFocus";
import { ARTIFACT_CLOSE_LABEL, ARTIFACT_CLOSE_TEXT } from "../artifactCopy";

const TITLE_ID = "task-document-title";
const OVERLAY = "fixed inset-0 z-50 m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-0 bg-black/40 p-3 sm:p-6";

type Props = { title: string; trigger: RefObject<HTMLButtonElement | null>; onClose: () => void; children: ReactNode };

export function TaskDocumentDialog({ title, trigger, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const close = () => {
    onClose();
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  };
  useDialogFocus(true, false, close, { trigger, dialog, heading });
  return (
    <dialog ref={dialog} open aria-modal="true" aria-labelledby={TITLE_ID} className={OVERLAY}>
      <section className="max-h-full w-full max-w-[1320px] scroll-pt-20 overflow-y-auto overscroll-contain rounded-xl border border-line bg-ground text-ink shadow-raised">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-raised px-4 py-2.5 sm:px-6">
          <h2 id={TITLE_ID} ref={heading} tabIndex={-1} className="min-w-0 text-[15px] font-semibold outline-none [overflow-wrap:anywhere]">{title}</h2>
          <Button type="button" size="sm" variant="ghost" aria-label={ARTIFACT_CLOSE_LABEL} onClick={close}><XIcon />{ARTIFACT_CLOSE_TEXT}</Button>
        </header>
        <div className="p-4 sm:p-6">{children}</div>
      </section>
    </dialog>
  );
}
