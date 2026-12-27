"use client";

import { useState } from "react";
import { ChevronDownIcon, ChevronUpIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

const ICON_SIZE = 14;

export function ExpandableNote({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const Icon = open ? ChevronUpIcon : ChevronDownIcon;
  return (
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex max-w-full items-start gap-1 rounded text-left hover:text-ink">
      <span aria-live="polite" className={cn("min-w-0", open ? "[overflow-wrap:anywhere]" : "truncate")}>{text}</span>
      <Icon size={ICON_SIZE} aria-hidden="true" className="mt-px shrink-0" />
    </button>
  );
}
