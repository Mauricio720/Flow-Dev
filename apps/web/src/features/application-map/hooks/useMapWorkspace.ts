"use client";

import { useEffect, useRef, useState } from "react";
import { useMapChat } from "../chat/useMapChat";
import type { MapLoad } from "../mapContract";
import { useFigureMoves } from "./useFigureMoves";
import { useLevelNavigation } from "./useLevelNavigation";
import { useMapOverlays } from "./useMapOverlays";
import { useMapSelection } from "./useMapSelection";
import { useMapView } from "./useMapView";

export type MapWorkspaceInput = { projectId: string; initial: MapLoad; initialLevelId: string | null; initialItemId?: string | null };

export function useMapWorkspace({ projectId, initial, initialLevelId, initialItemId = null }: MapWorkspaceInput) {
  const { levelId, openLevel } = useLevelNavigation(projectId, initialLevelId);
  const { selected, select } = useMapSelection(initial, initialItemId);
  const [draft, setDraft] = useState("");
  const overlays = useMapOverlays();
  const reloadMap = useRef<() => void>(() => {});
  const chat = useMapChat(projectId, () => reloadMap.current());
  const view = useMapView({ projectId, initial, requestActive: Boolean(chat.chat?.active) });
  useEffect(() => { reloadMap.current = () => void view.reload(); });
  const moves = useFigureMoves(projectId, view.map);
  return { levelId, openLevel, selected, select, draft, setDraft, overlays, chat, view, moves };
}

export type MapWorkspaceState = ReturnType<typeof useMapWorkspace>;
