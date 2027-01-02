import { IssueDeletionAction } from "@/features/issues/issue-deletion";
import { projectWorkPath } from "@/lib/navigation/projectRoutes";
import type { WorkSnapshot } from "../contract";
import { useWorkMapLinksContext } from "../hooks/useWorkMapLinks";
import { ClaimPanel } from "./ClaimPanel";
import { SourceSummary } from "./SourceSummary";
import { WorkAccountsSection } from "./WorkAccountsSection";
import { WorkMapContext } from "./WorkMapContext";
import { WorkMapLinks } from "./WorkMapLinks";

type Props = { snapshot: WorkSnapshot; projectId: string };

export function WorkDetailsTab({ snapshot, projectId }: Props) {
  const { view, detail } = snapshot;
  const mapLinks = useWorkMapLinksContext();
  return (
    <div className="space-y-4">
      <SourceSummary source={view.source} />
      <ClaimPanel view={view} />
      {mapLinks && <WorkMapLinks projectId={projectId} issueTitle={view.source.title || detail.task.title} links={mapLinks} />}
      <WorkMapContext projectId={projectId} taskId={detail.task.id} linked={Boolean(mapLinks?.data?.items.length)} />
      <WorkAccountsSection taskId={detail.task.id} viewerCanOperate={view.viewerCanOperate} />
      <IssueDeletionAction target={{ kind: "task", projectId, taskId: detail.task.id }} returnTo={projectWorkPath(projectId)} />
    </div>
  );
}
