import Link from "next/link";
import { projectSkillHumanItemPath } from "@/lib/navigation/projectRoutes";
import type { GuideItemView } from "../skillHumanContract";
import { OTHER_VERSION_PREFIX, PATHS_LABEL } from "../skillHumanCopy";

export function GuideItemDetails({ projectId, item }: { projectId: string; item: GuideItemView }) {
  return (
    <div className="space-y-1">
      {item.description ? <p className="text-sm text-ink-2 [overflow-wrap:anywhere]">{item.description}</p> : null}
      <ul aria-label={PATHS_LABEL} className="space-y-0.5">
        {item.paths.map((path) => <li key={path} className="font-mono text-xs text-ink-3 [overflow-wrap:anywhere]">{path}</li>)}
      </ul>
      {item.otherVersions.map((version) => (
        <p key={version.ref} className="text-xs text-ink-2 [overflow-wrap:anywhere]">
          <Link href={projectSkillHumanItemPath(projectId, version.ref)} className="underline">{OTHER_VERSION_PREFIX} {version.path}</Link>
        </p>
      ))}
    </div>
  );
}
