import { MapScreen } from "@/features/application-map";
import { loadMap } from "@/features/application-map/server/loadMap";
import { ProjectShell, ProjectUnavailable } from "@/features/projects/project-shell";
import { loadProjectContext } from "@/features/projects/project-shell/server/loadProjectContext";
import { loadViewer } from "@/lib/auth/viewer";
import { projectMapLevelPath, projectMapPath } from "@/lib/navigation/projectRoutes";

export async function MapRoute({ projectId, levelId, itemId }: { projectId: string; levelId: string | null; itemId: string | null }) {
  const path = levelId ? projectMapLevelPath(projectId, levelId) : projectMapPath(projectId);
  const context = await loadProjectContext(projectId, path);
  if (context.kind === "unavailable") return <ProjectUnavailable />;
  const [initial, viewer] = await Promise.all([loadMap(context.project.id, path), loadViewer()]);
  return (
    <ProjectShell project={context.project} section="map" isAdmin={viewer.isAdmin}>
      <MapScreen project={context.project} isAdmin={viewer.isAdmin} initial={initial} initialLevelId={levelId} initialItemId={itemId} />
    </ProjectShell>
  );
}
