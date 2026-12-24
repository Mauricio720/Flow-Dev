import { ProjectShell, ProjectUnavailable } from "@/features/projects/project-shell";
import { loadProjectContext } from "@/features/projects/project-shell/server/loadProjectContext";
import { SkillHumanItem } from "@/features/skill-human";
import { loadSkillHuman } from "@/features/skill-human/server/loadSkillHuman";
import { loadViewer } from "@/lib/auth/viewer";
import { projectSkillHumanItemPath } from "@/lib/navigation/projectRoutes";

export default async function SkillHumanItemPage({ params }: PageProps<"/projects/[projectId]/skill-human/[itemKey]">) {
  const { projectId, itemKey } = await params;
  const path = projectSkillHumanItemPath(projectId, itemKey);
  const context = await loadProjectContext(projectId, path);
  if (context.kind === "unavailable") return <ProjectUnavailable />;
  const [initial, viewer] = await Promise.all([loadSkillHuman(context.project.id, path), loadViewer()]);
  return (
    <ProjectShell project={context.project} section="skill-human" isAdmin={viewer.isAdmin}>
      <SkillHumanItem projectId={context.project.id} itemKey={itemKey} initial={initial} />
    </ProjectShell>
  );
}
