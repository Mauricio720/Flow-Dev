import Link from "next/link";
import { BLOCKED_TEXT } from "@/features/comprehension";
import { projectSkillHumanItemPath } from "@/lib/navigation/projectRoutes";
import { cn } from "@/lib/utils";
import { GUIDE_STATE_TONE } from "../guideStateTone";
import type { GuideItemView } from "../skillHumanContract";
import { STATE_TEXT } from "../skillHumanCopy";
import { GuideItemDetails } from "./GuideItemDetails";

export function GuideItemRow({ projectId, item }: { projectId: string; item: GuideItemView }) {
  return (
    <li className="min-w-0 space-y-2 rounded-xl border border-line bg-raised p-4 transition-colors hover:border-ink-3">
      <div className="flex items-start justify-between gap-2">
        <Link href={projectSkillHumanItemPath(projectId, item.ref)} className="min-w-0 text-[15px] font-semibold text-ink underline-offset-4 [overflow-wrap:anywhere] hover:underline">{item.name}</Link>
        <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-medium", GUIDE_STATE_TONE[item.state])}>{STATE_TEXT[item.state]}</span>
      </div>
      {item.blocked ? <p className="text-sm text-destructive">{BLOCKED_TEXT[item.blocked]}</p> : null}
      <GuideItemDetails projectId={projectId} item={item} />
    </li>
  );
}
