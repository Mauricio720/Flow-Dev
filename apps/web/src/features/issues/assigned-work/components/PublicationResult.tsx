import type { PublicationView } from "../publicationContract";
import { COMMITS_HEADING, LEFT_OUT_HEADING } from "../publicationCopy";

type Props = { latest: PublicationView | null };

function ItemList({ heading, items }: { heading: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-1">
      <h3 className="text-sm font-medium text-ink">{heading}</h3>
      <ul className="list-disc space-y-0.5 pl-5 text-sm text-ink-2">{items.map((item) => <li key={item} className="[overflow-wrap:anywhere]">{item}</li>)}</ul>
    </div>
  );
}

export function PublicationResult({ latest }: Props) {
  if (!latest || latest.state === "publishing") return null;
  return (
    <div className="space-y-3">
      <ItemList heading={COMMITS_HEADING} items={latest.commits} />
      <ItemList heading={LEFT_OUT_HEADING} items={latest.leftOut} />
    </div>
  );
}
