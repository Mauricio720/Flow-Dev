"use client";

import { useState, type ReactNode } from "react";
import type { TaskDetail } from "../contract";
import { PublicationActions } from "../components/PublicationActions";
import { publicationBarDetail } from "../components/PublicationBarDetail";
import { PublicationStage } from "../components/PublicationStage";
import { publicationBar } from "../publicationBarModel";
import type { PublicationStageView } from "../publicationContract";
import { isAwaitingMap, publicationTabState } from "../publicationModel";
import type { StageBarContent } from "../stageBarContract";
import { PUBLICATION_TAB_ID, PUBLICATION_TAB_LABEL, type StageTab } from "../stageTabs";
import { usePublicationStage, type PublicationStageState } from "./usePublicationStage";

type Input = { detail: TaskDetail; enabled: boolean; reader: boolean; refresh: () => Promise<void> };
type BarInput = { view: PublicationStageView; stage: PublicationStageState; reader: boolean; message: string | null; onMessage: (message: string | null) => void };

const alertOf = (message: string | null): ReactNode => (message ? <p role="alert" className="text-sm text-destructive">{message}</p> : null);

function publicationBarContent({ view, stage, reader, message, onMessage }: BarInput): StageBarContent {
  const model = publicationBar({ stage: view, reader });
  const primary = <PublicationActions view={view} stage={stage} reader={reader} onMessage={onMessage} />;
  return { headline: model.headline, detail: publicationBarDetail(model, view), message: alertOf(message), primary };
}

export function usePublicationTab({ detail, enabled, reader, refresh }: Input): { tab: StageTab | null; closed: boolean; read: () => Promise<void>; leadsFlow: boolean } {
  const scope = { projectId: detail.task.projectId, taskId: detail.task.id };
  const stage = usePublicationStage(scope, { enabled, reader, refresh });
  const [message, setMessage] = useState<string | null>(null);
  const view = stage.view;
  const closed = Boolean(view?.worktree?.removedAt);
  const state = enabled && view ? publicationTabState(view) : null;
  const [mapHeld, setMapHeld] = useState(false);
  if (!mapHeld && view && isAwaitingMap(view)) setMapHeld(true);
  if (!state || !view) return { tab: null, closed, read: stage.read, leadsFlow: mapHeld };
  const bar = publicationBarContent({ view, stage, reader, message, onMessage: setMessage });
  return { tab: { id: PUBLICATION_TAB_ID, label: PUBLICATION_TAB_LABEL, state, panel: <PublicationStage scope={scope} stage={stage} />, bar }, closed, read: stage.read, leadsFlow: mapHeld };
}
