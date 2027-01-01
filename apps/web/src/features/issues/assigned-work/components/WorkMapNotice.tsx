import type { WorkSnapshot } from "../contract";
import type { WorkMapLinksState } from "../hooks/useWorkMapLinks";
import { UNLINKED_NOTE } from "../mapLinksCopy";
import { MapLinkAdder } from "./MapLinkAdder";

const IMPORTED_ORIGIN = "external";

type Props = { projectId: string; snapshot: WorkSnapshot; links: WorkMapLinksState };

export function WorkMapNotice({ projectId, snapshot: { view, detail }, links }: Props) {
  const { data } = links;
  if (view.source.origin !== IMPORTED_ORIGIN || !data?.mapHasItems || data.items.length) return null;
  return (
    <section aria-label="Issue sem vínculo com o mapa" className="space-y-3 rounded-lg border border-line bg-surface px-3 py-3">
      <p className="text-sm text-ink-2">{UNLINKED_NOTE}</p>
      {links.message && <p role="alert" className="text-sm text-destructive">{links.message}</p>}
      {data.canEdit && <MapLinkAdder projectId={projectId} issueTitle={view.source.title || detail.task.title} links={links} />}
    </section>
  );
}
