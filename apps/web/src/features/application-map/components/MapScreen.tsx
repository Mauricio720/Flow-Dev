"use client";

import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { useMapWorkspace, type MapWorkspaceInput } from "../hooks/useMapWorkspace";
import { MAP_LOADING } from "../mapCopy";
import { MapFailure } from "./MapFailure";
import { MapWorkspace } from "./MapWorkspace";

export function MapScreen(input: MapWorkspaceInput) {
  const workspace = useMapWorkspace(input);
  const { map, failure, reload } = workspace.view;
  if (map) return <MapWorkspace projectId={input.projectId} map={map} workspace={workspace} />;
  return failure ? <MapFailure stale={false} onRetry={() => void reload()} /> : <LoadingSkeleton label={MAP_LOADING} shape="document" />;
}
