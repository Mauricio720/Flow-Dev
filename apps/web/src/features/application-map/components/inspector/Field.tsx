import type { ReactNode } from "react";
import { NOT_INFORMED } from "./inspectorCopy";

export function Field({ label, mono = false, children }: { label: string; mono?: boolean; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-ink-3">{label}</dt>
      <dd className={mono ? "font-mono text-xs break-all text-ink" : "text-sm break-words text-ink"}>{children || <span className="text-ink-3">{NOT_INFORMED}</span>}</dd>
    </div>
  );
}
