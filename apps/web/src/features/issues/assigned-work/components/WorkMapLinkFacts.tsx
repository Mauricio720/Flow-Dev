import { formatMoment } from "@/lib/tasks/formatMoment";
import type { WorkMapLink } from "../hooks/useWorkMapLinks";
import { UNKNOWN_PERSON } from "../mapLinksCopy";

function Moment({ value }: { value: string }) {
  return <time dateTime={value} suppressHydrationWarning>{formatMoment(value)}</time>;
}

export function WorkMapLinkFacts({ link, state }: { link: WorkMapLink; state: string | null }) {
  return (
    <p className="text-xs text-ink-3">
      {state && <>Estado: {state} · </>}
      Revisão base {link.baseRevision} · Vinculado por {link.createdByName ?? UNKNOWN_PERSON} em <Moment value={link.createdAt} />
      {link.version > 1 && <> · Alterado por {link.updatedByName ?? UNKNOWN_PERSON} em <Moment value={link.updatedAt} /></>}
    </p>
  );
}
