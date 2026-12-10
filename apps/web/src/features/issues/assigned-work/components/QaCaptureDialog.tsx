"use client";

import Image from "next/image";
import { useId, useRef, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { useDialogFocus } from "@/hooks/useDialogFocus";
import { QA_CAPTURE_CLOSE_LABEL } from "../qaCopy";

export type OpenedCapture = { src: string; caption: string };
type Props = { title: string; capture: OpenedCapture; trigger: RefObject<HTMLButtonElement | null>; onClose: () => void };

const INTRINSIC_WIDTH = 1200;
const INTRINSIC_HEIGHT = 800;

export function QaCaptureDialog({ title, capture, trigger, onClose }: Props) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const close = () => {
    onClose();
    requestAnimationFrame(() => trigger.current?.focus());
  };
  useDialogFocus(true, false, close, { trigger, dialog, heading });
  return (
    <dialog ref={dialog} open aria-modal="true" aria-labelledby={titleId} className="fixed inset-0 z-50 m-0 flex min-h-full w-full max-w-none items-center justify-center border-0 bg-black/40 p-3 backdrop:bg-black/40 sm:p-6">
      <section className="flex max-h-[calc(100vh-2rem)] max-w-full flex-col gap-3 rounded-xl border border-line bg-raised p-5 text-ink shadow-raised">
        <header className="flex items-start justify-between gap-4">
          <h2 id={titleId} ref={heading} tabIndex={-1} className="text-lg font-semibold [overflow-wrap:anywhere]">{title}</h2>
          <Button type="button" variant="outline" size="sm" onClick={close}>{QA_CAPTURE_CLOSE_LABEL}</Button>
        </header>
        <figure className="min-h-0 space-y-2 overflow-auto">
          <Image src={capture.src} alt={capture.caption} width={INTRINSIC_WIDTH} height={INTRINSIC_HEIGHT} unoptimized loading="eager" className="block h-auto w-auto max-w-none" />
          <figcaption className="text-sm text-ink-2">{capture.caption}</figcaption>
        </figure>
      </section>
    </dialog>
  );
}
