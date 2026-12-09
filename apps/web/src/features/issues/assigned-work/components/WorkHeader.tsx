import type { WorkSnapshot } from "../contract";
import { ClaimBadge } from "./ClaimBadge";

export function WorkHeader({ snapshot }: { snapshot: WorkSnapshot }) {
  const { view, detail } = snapshot;
  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <p className="font-mono text-xs text-ink-3">#{view.source.issueNumber}</p>
      <h1 className="min-w-0 flex-1 basis-60 text-balance text-xl font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">{view.source.title || detail.task.title}</h1>
      <ClaimBadge view={view} />
    </header>
  );
}
