import { BREADCRUMB_LABEL, ROOT_LEVEL_NAME } from "../mapCopy";
import type { MapEntity } from "../mapContract";
import { LevelLink } from "./LevelLink";

type Props = { projectId: string; trail: MapEntity[]; onOpen: (levelId: string | null) => void };

export function MapBreadcrumb({ projectId, trail, onOpen }: Props) {
  const parts = [{ id: null, name: ROOT_LEVEL_NAME }, ...trail.map(({ id, name }) => ({ id, name }))];
  return (
    <nav aria-label={BREADCRUMB_LABEL} className="min-w-0">
      <ol className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-ink-3">
        {parts.map((part, index) => (
          <li key={part.id ?? "root"} aria-current={index === parts.length - 1 ? "page" : undefined} className="flex min-w-0 items-center gap-1.5">
            {index > 0 ? <span aria-hidden="true">/</span> : null}
            <LevelLink projectId={projectId} levelId={part.id} onOpen={onOpen} className={index === parts.length - 1 ? "truncate font-medium text-ink" : "truncate hover:text-ink"}>{part.name}</LevelLink>
          </li>
        ))}
      </ol>
    </nav>
  );
}
