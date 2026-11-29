"use client";

import type { TaskDetail } from "../contract";
import { publicationTabState } from "../publicationModel";
import { PUBLICATION_TAB_ID, PUBLICATION_TAB_LABEL, type StageTab } from "../stageTabs";
import { PublicationStage } from "../components/PublicationStage";
import { usePublicationStage } from "./usePublicationStage";

type Input = { detail: TaskDetail; enabled: boolean; reader: boolean; refresh: () => Promise<void> };

export function usePublicationTab({ detail, enabled, reader, refresh }: Input): { tab: StageTab | null; closed: boolean; read: () => Promise<void> } {
  const stage = usePublicationStage({ projectId: detail.task.projectId, taskId: detail.task.id }, { enabled, reader, refresh });
  const view = stage.view;
  const closed = Boolean(view?.worktree?.removedAt);
  const state = enabled && view ? publicationTabState(view) : null;
  if (!state) return { tab: null, closed, read: stage.read };
  const panel = <PublicationStage reader={reader} stage={stage} />;
  return { tab: { id: PUBLICATION_TAB_ID, label: PUBLICATION_TAB_LABEL, state, panel }, closed, read: stage.read };
}
