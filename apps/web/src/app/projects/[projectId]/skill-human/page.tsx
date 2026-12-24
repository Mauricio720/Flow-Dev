import { ProjectShell, ProjectUnavailable } from "@/features/projects/project-shell";
import { loadProjectContext } from "@/features/projects/project-shell/server/loadProjectContext";
import { SkillHumanList } from "@/features/skill-human";
import { loadSkillHuman } from "@/features/skill-human/server/loadSkillHuman";
import { loadViewer } from "@/lib/auth/viewer";
import { projectSkillHumanPath } from "@/lib/navigation/projectRoutes";

export default async function SkillHumanPage({ params, searchParams }: PageProps<"/projects/[projectId]/skill-human">) {
  const { projectId } = await params;
  const path = projectSkillHumanPath(projectId);
  const context = await loadProjectContext(projectId, path);
  if (context.kind === "unavailable") return <ProjectUnavailable />;
  const [initial, viewer, query] = await Promise.all([loadSkillHuman(context.project.id, path), loadViewer(), searchParams]);
  return (
    <ProjectShell project={context.project} section="skill-human" isAdmin={viewer.isAdmin}>
      <SkillHumanList projectId={context.project.id} initial={initial} missing={Boolean(query.ausente)} />
    </ProjectShell>
  );
}
