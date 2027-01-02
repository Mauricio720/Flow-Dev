import { Button } from "@/components/ui/button";
import type { MapView } from "../../mapContract";
import { useItemHistory } from "../../hooks/useItemHistory";
import { HISTORY_EMPTY, HISTORY_FAILED, HISTORY_LOADING, HISTORY_TITLE, SEE_MORE } from "./inspectorCopy";
import { RevisionChange } from "./RevisionChange";

export function ItemHistory({ projectId, itemId, map }: { projectId: string; itemId: string; map: MapView }) {
  const { history, loadMore } = useItemHistory(projectId, itemId, map.revision);
  return (
    <section aria-label={HISTORY_TITLE} className="space-y-1">
      <h3 className="text-xs text-ink-3">{HISTORY_TITLE}</h3>
      {!history ? <p role="status" className="text-sm text-ink-2">{HISTORY_LOADING}</p> : null}
      {history?.failed ? <p role="alert" className="text-sm text-state-error-ink">{HISTORY_FAILED}</p> : null}
      {history && !history.failed && !history.items.length ? <p className="text-sm text-ink-2">{HISTORY_EMPTY}</p> : null}
      <ul>{history?.items.map((revision) => <RevisionChange key={revision.number} projectId={projectId} revision={revision} map={map} />)}</ul>
      {history?.nextCursor ? <Button type="button" variant="outline" size="sm" onClick={() => void loadMore()}>{SEE_MORE}</Button> : null}
    </section>
  );
}
