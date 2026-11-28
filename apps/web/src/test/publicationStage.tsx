import { act, render, screen } from "@testing-library/react";
import { detailWith, sessionOf } from "@/test/execution";
import { PUBLISH_SESSION_ID } from "@/test/publication";
import { taskApi } from "@/test/taskApi";
import type { PublicationStageView } from "@/features/issues/assigned-work/publicationContract";
import { usePublicationStage } from "@/features/issues/assigned-work/hooks/usePublicationStage";
import { PublicationStage } from "@/features/issues/assigned-work/components/PublicationStage";
import { SessionDialogScope } from "@/features/issues/assigned-work/components/SessionDialogScope";

const SESSIONS = [sessionOf({ id: PUBLISH_SESSION_ID, runtime: "flow_dev" })];
export const ACTION_LABELS = ["Publicar", "Tentar de novo", "Publicar de novo", "Remover worktree"];

function Host({ reader }: { reader: boolean }) {
  const detail = detailWith(SESSIONS);
  const scope = { projectId: detail.task.projectId, taskId: detail.task.id };
  const stage = usePublicationStage(scope, { enabled: true, reader, refresh: async () => undefined });
  return <SessionDialogScope scope={scope} sessions={SESSIONS} reader={reader}><PublicationStage reader={reader} stage={stage} /></SessionDialogScope>;
}

export async function mountPublication(view: PublicationStageView, reader = false) {
  taskApi.publication.get.query.mockResolvedValue(view);
  render(<Host reader={reader} />);
  await act(async () => undefined);
}

export const buttonNames = () => screen.queryAllByRole("button").map((button) => button.textContent);
export const actionButtons = () => buttonNames().filter((name) => ACTION_LABELS.includes(name ?? ""));
