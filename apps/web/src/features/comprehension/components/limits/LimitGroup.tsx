import type { ReactNode } from "react";

export function LimitGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <h3 className="text-xs text-ink-3">{label}</h3>
      <ul aria-label={label} className="space-y-1 text-sm text-ink-2">{children}</ul>
    </div>
  );
}
