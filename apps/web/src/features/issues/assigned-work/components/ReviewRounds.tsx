"use client";

import type { TaskDetail } from "../contract";
import { useArtifactViewer } from "../hooks/useArtifactViewer";
import type { ReviewCycleView } from "../reviewContract";
import { REVIEW_STAGE_LABEL } from "../reviewCopy";
import { ArtifactViewer } from "./ArtifactViewer";
import { ReviewRoundList } from "./ReviewRoundList";

type Props = { detail: TaskDetail; cycle: ReviewCycleView | null };

export function ReviewRounds({ detail, cycle }: Props) {
  const viewer = useArtifactViewer({ projectId: detail.task.projectId, taskId: detail.task.id });
  return (
    <section aria-label={REVIEW_STAGE_LABEL} className="space-y-6">
      <ReviewRoundList rounds={cycle?.rounds ?? []} viewer={viewer} />
      <ArtifactViewer viewer={viewer} />
    </section>
  );
}
