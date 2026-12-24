import { taskArtifactVersions, taskArtifacts, taskMachines } from "../src/infra/database/schema";
import { world } from "./terminal-tracking-support";

export async function ownTask(setup: Awaited<ReturnType<typeof world>>["setup"], hostId: string) {
  await setup.database.insert(taskMachines).values({ taskId: setup.taskId, hostId, assignedBy: setup.ownerId }).onConflictDoNothing();
}

export async function seedManualTestTaskSet(setup: Awaited<ReturnType<typeof world>>["setup"], complete: boolean, empty: boolean) {
  if (empty) {
    await seedFile(setup, "docs/tasks/_tasks.md", '---\nschema_version: "compozy.tasks/v2"\nworkflow: trigger\ngraph:\n  nodes: []\n  edges: []\n---\n');
    return;
  }
  const manifest = `---\nschema_version: "compozy.tasks/v2"\nworkflow: trigger\ngraph:\n  nodes:\n    - id: task_01\n      file: task_01.md\n  edges: []\n---\n`;
  await seedFile(setup, "docs/tasks/_tasks.md", manifest);
  await seedFile(setup, "docs/tasks/task_01.md", `---\nstatus: ${complete ? "completed" : "in_progress"}\n---\n`);
}

async function seedFile(setup: Awaited<ReturnType<typeof world>>["setup"], path: string, content: string) {
  const [artifact] = await setup.database.insert(taskArtifacts).values({ taskId: setup.taskId, projectId: setup.project.id, relativePath: path, latestVersion: 1 }).returning();
  await setup.database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version: 1, skill: "spec-to-tasks", content, sha256: "a".repeat(64), byteSize: Buffer.byteLength(content), trigger: "stop" });
}
