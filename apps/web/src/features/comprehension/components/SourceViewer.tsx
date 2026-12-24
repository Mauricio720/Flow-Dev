"use client";

import { useRef } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { GENERATED_SOURCE_DESCRIPTION, SOURCE_LABEL } from "../comprehensionCopy";
import type { SourceRange } from "../sourceSegments";
import { SourceText } from "./SourceText";

export type SourceTarget = { path: string; range: SourceRange };

type Props = { files: { path: string; text: string }[]; target: SourceTarget | null; onClose: () => void };

export function SourceViewer({ files, target, onClose }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const file = files.find((candidate) => candidate.path === target?.path);
  const reveal = (element: HTMLElement | null) => element?.scrollIntoView?.({ block: "center" });
  const focusPanel = (event: Event) => {
    event.preventDefault();
    panel.current?.focus();
  };
  return (
    <Sheet open={Boolean(target && file)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent ref={panel} tabIndex={-1} onOpenAutoFocus={focusPanel} className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>{SOURCE_LABEL}: <span className="font-mono text-[13px]">{file?.path}</span></SheetTitle>
          <SheetDescription>{GENERATED_SOURCE_DESCRIPTION}</SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-6">{file && target ? <SourceText text={file.text} range={target.range} markRef={reveal} /> : null}</div>
      </SheetContent>
    </Sheet>
  );
}
