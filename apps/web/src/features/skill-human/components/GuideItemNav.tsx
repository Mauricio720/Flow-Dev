import Link from "next/link";
import { projectSkillHumanItemPath } from "@/lib/navigation/projectRoutes";
import type { GuideGroup, GuideItemView } from "../skillHumanContract";
import { GROUP_TEXT, ITEM_NAV_LABEL, STATE_TEXT } from "../skillHumanCopy";

type Props = { projectId: string; catalog: { groups: GuideGroup[] } | null; currentRef: string; currentState: GuideItemView["state"] | null };
type GroupProps = Pick<Props, "projectId" | "currentRef" | "currentState"> & { group: GuideGroup };

const LINK_FRAME = "block rounded-lg px-2.5 py-2 transition-colors hover:bg-accent focus-visible:-outline-offset-2 aria-[current]:bg-raised aria-[current]:ring-1 aria-[current]:ring-line";

function NavGroup({ projectId, currentRef, currentState, group }: GroupProps) {
  return (
    <section aria-label={GROUP_TEXT[group.type].title} className="space-y-1">
      <h2 className="px-2.5 text-xs font-medium text-ink-3">{GROUP_TEXT[group.type].title} ({group.items.length})</h2>
      <ul>
        {group.items.map((item) => (
          <li key={item.ref}>
            <Link href={projectSkillHumanItemPath(projectId, item.ref)} aria-current={item.ref === currentRef ? "page" : undefined} className={LINK_FRAME}>
              <span className="block text-sm font-medium text-ink [overflow-wrap:anywhere]">{item.name}</span>
              <span className="block text-xs text-ink-2">{STATE_TEXT[item.ref === currentRef ? currentState ?? item.state : item.state]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function GuideItemNav({ projectId, catalog, currentRef, currentState }: Props) {
  if (!catalog) return null;
  const filled = catalog.groups.filter((group) => group.items.length > 0);
  return (
    <nav aria-label={ITEM_NAV_LABEL} className="hidden w-72 shrink-0 space-y-5 overflow-y-auto border-r border-line bg-surface p-3 lg:block">
      {filled.map((group) => <NavGroup key={group.type} projectId={projectId} currentRef={currentRef} currentState={currentState} group={group} />)}
    </nav>
  );
}
