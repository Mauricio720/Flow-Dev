"use client";

import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import type { Project } from "@/lib/projects/contract";
import { useMapWorkspace, type MapWorkspaceInput } from "../hooks/useMapWorkspace";
import { MAP_LOADING } from "../mapCopy";
import { MapFailure } from "./MapFailure";
import { MapWorkspace } from "./MapWorkspace";

type Props = Omit<MapWorkspaceInput, "projectId"> & { project: Project; isAdmin: boolean };

export function MapScreen({ project, isAdmin, ...input }: Props) {
  const workspace = useMapWorkspace({ projectId: project.id, ...input });
  const { map, failure, reload } = workspace.view;
  if (map) return <MapWorkspace project={project} isAdmin={isAdmin} map={map} workspace={workspace} />;
  return failure ? <MapFailure stale={false} onRetry={() => void reload()} /> : <LoadingSkeleton label={MAP_LOADING} shape="document" />;
}
