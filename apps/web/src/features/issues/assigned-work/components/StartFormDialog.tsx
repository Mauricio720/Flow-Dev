"use client";

import { useId, useRef, type ReactNode, type RefObject } from "react";
import { useDialogFocus } from "@/hooks/useDialogFocus";

type Props = {
  title: string;
  trigger: RefObject<HTMLButtonElement | null>;
  busy: boolean;
  onClose: () => void;
  children: (close: () => void) => ReactNode;
};

export function StartFormDialog({ title, trigger, busy, onClose, children }: Props) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const close = () => {
    onClose();
    requestAnimationFrame(() => trigger.current?.focus());
  };
  useDialogFocus(true, busy, close, { trigger, dialog, heading });
  return (
    <dialog ref={dialog} open aria-modal="true" aria-labelledby={titleId} className="fixed inset-0 z-50 m-0 flex min-h-full w-full max-w-none items-center justify-center border-0 bg-black/40 p-3 backdrop:bg-black/40 sm:p-6">
      <section className="max-h-[calc(100vh-2rem)] w-full max-w-2xl space-y-5 overflow-y-auto rounded-xl border border-line bg-raised p-5 text-ink shadow-raised sm:p-6">
        <h2 id={titleId} ref={heading} tabIndex={-1} className="text-lg font-semibold">{title}</h2>
        {children(close)}
      </section>
    </dialog>
  );
}
