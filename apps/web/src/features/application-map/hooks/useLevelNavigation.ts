"use client";

import { useEffect, useState } from "react";
import { mapLevelFromPath, projectMapLevelPath, projectMapPath } from "@/lib/navigation/projectRoutes";

export function useLevelNavigation(projectId: string, initialLevelId: string | null) {
  const [levelId, setLevelId] = useState(initialLevelId);
  useEffect(() => {
    const followHistory = () => setLevelId(mapLevelFromPath(projectId, window.location.pathname));
    window.addEventListener("popstate", followHistory);
    return () => window.removeEventListener("popstate", followHistory);
  }, [projectId]);
  function openLevel(next: string | null) {
    if (next === levelId) return;
    setLevelId(next);
    window.history.pushState(null, "", next ? projectMapLevelPath(projectId, next) : projectMapPath(projectId));
  }
  return { levelId, openLevel };
}
