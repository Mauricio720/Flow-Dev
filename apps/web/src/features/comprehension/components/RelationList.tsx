import { useId, type ReactNode } from "react";
import { CITED_BY_LABEL, CITES_LABEL, RELATIONS_LABEL } from "../comprehensionCopy";
import type { Relation } from "../comprehensionModel";

export type RenderRelation = (relation: Relation) => ReactNode;

type GroupProps = { label: string; relations: Relation[]; renderRelation?: RenderRelation };

function Group({ label, relations, renderRelation }: GroupProps) {
  if (!relations.length) return null;
  return (
    <div className="space-y-1">
      <h3 className="text-xs text-ink-3">{label}</h3>
      <ul aria-label={label} className="space-y-1">
        {relations.map((relation, index) => (
          <li key={`${relation.ref}-${relation.path}-${relation.line}-${index}`} className="flex flex-wrap items-baseline gap-2 text-sm text-ink">
            {renderRelation ? renderRelation(relation) : <span>{relation.title}</span>}
            <span className="font-mono text-xs text-ink-3 [overflow-wrap:anywhere]">{relation.path}:{relation.line}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RelationList({ relations, renderRelation }: { relations: Relation[]; renderRelation?: RenderRelation }) {
  const headingId = useId();
  if (!relations.length) return null;
  return (
    <section aria-labelledby={headingId} className="space-y-2">
      <h2 id={headingId} className="text-[15px] font-semibold text-ink">{RELATIONS_LABEL}</h2>
      <Group label={CITES_LABEL} relations={relations.filter((item) => item.direction === "cites")} renderRelation={renderRelation} />
      <Group label={CITED_BY_LABEL} relations={relations.filter((item) => item.direction === "cited_by")} renderRelation={renderRelation} />
    </section>
  );
}
