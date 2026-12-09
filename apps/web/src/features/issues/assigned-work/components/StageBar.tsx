"use client";

import type { StageBarContent } from "../stageBarContract";
import { STAGE_BAR_LABEL } from "../stageBarCopy";

export function StageBar({ bar }: { bar: StageBarContent }) {
  return (
    <section aria-label={STAGE_BAR_LABEL} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-line bg-surface px-3 py-2">
      <div className="min-w-0 flex-1 basis-56 space-y-0.5">
        <p aria-live="polite" className="text-sm font-semibold leading-snug text-ink">{bar.headline}</p>
        {bar.detail ? <div className="text-xs leading-snug text-ink-2">{bar.detail}</div> : null}
      </div>
      {bar.primary || bar.secondary ? <div className="flex flex-wrap items-center gap-2">{bar.secondary}{bar.primary}</div> : null}
      {bar.message ? <div className="basis-full text-sm">{bar.message}</div> : null}
    </section>
  );
}
