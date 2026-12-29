"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { STAGE_BAR_LABEL } from "../stageBarCopy";
import type { StageTab } from "../stageTabs";
import { stageToneOf } from "../stageTone";

type Props = { stage: Pick<StageTab, "id" | "label" | "bar">; action?: ReactNode };

export function StageBar({ stage, action = null }: Props) {
  const { bar } = stage;
  const tone = stageToneOf(stage.id);
  return (
    <section aria-label={STAGE_BAR_LABEL} className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border bg-raised px-3 py-2", tone.frame)}>
      <span className={cn("shrink-0 rounded-md px-2 py-0.5 text-xs font-medium", tone.chip)}>{stage.label}</span>
      <div className="min-w-0 flex-1 basis-48 space-y-0.5">
        <p aria-live="polite" className="text-sm font-semibold leading-snug text-ink">{bar.headline}</p>
        {bar.detail ? <div className="text-xs leading-snug text-ink-2">{bar.detail}</div> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2 empty:hidden">{bar.secondary}{action}{bar.primary}</div>
      {bar.message ? <div className="basis-full text-sm">{bar.message}</div> : null}
    </section>
  );
}
