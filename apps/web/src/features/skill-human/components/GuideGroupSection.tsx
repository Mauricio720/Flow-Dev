import { useId } from "react";
import type { GuideGroup } from "../skillHumanContract";
import { GROUP_TEXT, searchedText } from "../skillHumanCopy";
import { GuideItemRow } from "./GuideItemRow";

export function GuideGroupSection({ projectId, group }: { projectId: string; group: GuideGroup }) {
  const headingId = useId();
  const text = GROUP_TEXT[group.type];
  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <h2 id={headingId} className="text-[15px] font-semibold text-ink">{text.title} <span className="font-normal text-ink-3">({group.items.length})</span></h2>
      {group.items.length ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(20rem,100%),1fr))] gap-3">{group.items.map((item) => <GuideItemRow key={item.ref} projectId={projectId} item={item} />)}</ul>
      ) : (
        <div className="rounded-xl border border-dashed border-line p-4 text-sm text-ink-2">
          <p className="font-medium text-ink">{text.empty}</p>
          <p>{searchedText(text.folders)}</p>
        </div>
      )}
    </section>
  );
}
