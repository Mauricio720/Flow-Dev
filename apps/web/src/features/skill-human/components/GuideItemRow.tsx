import Link from "next/link";
import { BLOCKED_TEXT } from "@/features/comprehension";
import { projectSkillHumanItemPath } from "@/lib/navigation/projectRoutes";
import type { GuideItemView } from "../skillHumanContract";
import { STATE_TEXT } from "../skillHumanCopy";
import { GuideItemDetails } from "./GuideItemDetails";

export function GuideItemRow({ projectId, item }: { projectId: string; item: GuideItemView }) {
  return (
    <li className="space-y-1 rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Link href={projectSkillHumanItemPath(projectId, item.ref)} className="text-[15px] font-semibold text-ink underline-offset-4 [overflow-wrap:anywhere] hover:underline">{item.name}</Link>
        <span className="text-xs font-medium text-ink-2">{STATE_TEXT[item.state]}</span>
      </div>
      {item.blocked ? <p className="text-sm text-destructive">{BLOCKED_TEXT[item.blocked]}</p> : null}
      <GuideItemDetails projectId={projectId} item={item} />
    </li>
  );
}
