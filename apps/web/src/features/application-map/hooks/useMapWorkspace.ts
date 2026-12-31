"use client";

import { useEffect, useRef, useState } from "react";
import { useMapChat } from "../chat/useMapChat";
import type { MapLoad } from "../mapContract";
import { useFigureMoves } from "./useFigureMoves";
import { useLevelNavigation } from "./useLevelNavigation";
import { useMapSelection } from "./useMapSelection";
import { useMapView } from "./useMapView";

export type MapWorkspaceInput = { projectId: string; initial: MapLoad; initialLevelId: string | null };

export function useMapWorkspace({ projectId, initial, initialLevelId }: MapWorkspaceInput) {
  const { levelId, openLevel } = useLevelNavigation(projectId, initialLevelId);
  const { selected, select } = useMapSelection();
  const [draft, setDraft] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const reloadMap = useRef<() => void>(() => {});
  const chat = useMapChat(projectId, () => reloadMap.current());
  const view = useMapView({ projectId, initial, requestActive: Boolean(chat.chat?.active) });
  useEffect(() => { reloadMap.current = () => void view.reload(); });
  const moves = useFigureMoves(projectId, view.map);
  const drawer = { open: drawerOpen, onOpenChange: setDrawerOpen };
  return { levelId, openLevel, selected, select, draft, setDraft, drawer, chat, view, moves };
}

export type MapWorkspaceState = ReturnType<typeof useMapWorkspace>;
