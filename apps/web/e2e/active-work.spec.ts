import { expect, test } from "./fixtures";
import { seedRunningSession } from "./fixtures/activitySeed";

const ACTIVITY_LEAD_MS = 60_000;
const SECOND_ISSUE_NUMBER = 43;

test("V-10a the work with the latest activity comes first with its current stage", async ({ page, seed, workSeed, db, signInAs }) => {
  const operator = await seed.operator();
  const project = await seed.project({ assignedTo: [operator] });
  const first = await workSeed.approvedWork(project, operator);
  const second = await workSeed.approvedWork(project, operator, { issueNumber: SECOND_ISSUE_NUMBER });
  await seedRunningSession(db, { taskId: first.taskId, projectId: project.id, operator, at: new Date(Date.now() + ACTIVITY_LEAD_MS) });
  await signInAs(page, operator);
  await page.goto(`/projects/${project.id}/work`);
  const list = page.getByRole("list", { name: "Trabalho em andamento", exact: true });
  const rows = list.getByRole("listitem");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0).getByRole("link")).toHaveAttribute("href", `/projects/${project.id}/work/${first.taskId}`);
  await expect(rows.nth(0)).toContainText("Execução · Em andamento");
  await expect(rows.nth(0)).toContainText("Sessão do Claude Code: Em andamento");
  await expect(rows.nth(1).getByRole("link")).toHaveAttribute("href", `/projects/${project.id}/work/${second.taskId}`);
  await expect(rows.nth(1)).toContainText("Planejamento · Concluída");
  await expect(rows.nth(1)).toContainText("Rota do planejamento aprovada");
  for (const index of [0, 1]) await expect(rows.nth(index)).toContainText("atualizada em");
});
