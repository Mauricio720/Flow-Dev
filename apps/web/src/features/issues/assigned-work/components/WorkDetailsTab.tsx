import { IssueDeletionAction } from "@/features/issues/issue-deletion";
import { projectWorkPath } from "@/lib/navigation/projectRoutes";
import type { WorkSnapshot } from "../contract";
import { ClaimPanel } from "./ClaimPanel";
import { SourceSummary } from "./SourceSummary";
import { WorkAccountsSection } from "./WorkAccountsSection";

type Props = { snapshot: WorkSnapshot; projectId: string };

export function WorkDetailsTab({ snapshot, projectId }: Props) {
  const { view, detail } = snapshot;
  return (
    <div className="space-y-4">
      <SourceSummary source={view.source} />
      <ClaimPanel view={view} />
      <WorkAccountsSection taskId={detail.task.id} viewerCanOperate={view.viewerCanOperate} />
      <IssueDeletionAction target={{ kind: "task", projectId, taskId: detail.task.id }} returnTo={projectWorkPath(projectId)} />
    </div>
  );
}
