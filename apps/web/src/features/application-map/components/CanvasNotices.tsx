import { Panel } from "@xyflow/react";
import type { ReactNode } from "react";

export function CanvasNotices({ failure, empty }: { failure: string | null; empty: ReactNode }) {
  return (
    <>
      {empty ? (
        <div className="pointer-events-none absolute inset-0 z-5 flex items-center justify-center p-6">
          {typeof empty === "string" ? <p className="max-w-sm rounded-lg bg-ground px-4 py-3 text-center text-sm text-ink-2">{empty}</p> : empty}
        </div>
      ) : null}
      {failure ? <Panel position="top-center"><p role="alert" className="rounded-lg border border-state-error/50 bg-state-error-wash px-3 py-2 text-sm text-state-error-ink">{failure}</p></Panel> : null}
    </>
  );
}
