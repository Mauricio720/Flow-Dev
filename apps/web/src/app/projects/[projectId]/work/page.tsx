import { redirect } from "next/navigation";
import { AssignedWork } from "@/features/issues/assigned-work";
import { loadWorkList } from "@/features/issues/assigned-work/server/loadWorkList";
import { ProjectShell, ProjectUnavailable } from "@/features/projects/project-shell";
import { loadProjectContext } from "@/features/projects/project-shell/server/loadProjectContext";
import { getAuthSession } from "@/lib/auth/session";
import { loadViewer } from "@/lib/auth/viewer";
import { expiredSessionPath, projectWorkPath } from "@/lib/navigation/projectRoutes";

export default async function ProjectWorkPage({ params }: PageProps<"/projects/[projectId]/work">) {
  const { projectId } = await params;
  const context = await loadProjectContext(projectId, projectWorkPath(projectId));
  if (context.kind === "unavailable") return <ProjectUnavailable />;
  const [initial, viewer, session] = await Promise.all([loadWorkList(context.project.id), loadViewer(), getAuthSession()]);
  if (!session) redirect(expiredSessionPath(projectWorkPath(projectId)));
  return (
    <ProjectShell project={context.project} section="work" isAdmin={viewer.isAdmin}>
      <AssignedWork project={context.project} initial={initial} viewerId={session.user.id} />
    </ProjectShell>
  );
}
