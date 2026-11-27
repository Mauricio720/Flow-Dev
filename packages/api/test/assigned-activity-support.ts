import { eq, sql } from "drizzle-orm";
import { taskArtifacts, taskArtifactVersions, taskIssueClaims, taskOperations, taskPlanningDecisions, taskReviewCycles, taskRouteSwitches, taskSessionPlans, taskTerminalEvents, taskTerminalMessages, taskTerminalSessions, taskWorktreeChoices, tasks } from "../src/infra/database/schema";
import { manifestWith } from "../src/application/services/tasks-set/manifestFixture";
import { taskFileWith } from "../src/application/services/tasks-set/taskFileFixture";
import type { AssignedFixture } from "./assigned-support";
import { issue } from "./assigned-world";

let sequence = 0;

export async function seedActivityWork(f: AssignedFixture, claimedAt = new Date("2026-11-25T13:57:00Z"), operatorId = f.u1.id) {
  const number = 7000 + sequence++;
  const itemId = `PVTI_activity_${number}`;
  const issueNodeId = `I_fixture_${number}`;
  f.world.add({ id: itemId, issue: issue(number, [88, 99]) });
  const result = await f.caller(operatorId).claim({ projectId: f.project.id, issueNodeId, boardItemId: itemId, requestKey: crypto.randomUUID() });
  await f.database.update(taskIssueClaims).set({ claimedAt }).where(eq(taskIssueClaims.taskId, result.taskId));
  return result.taskId;
}

export async function seedActivityEvent(f: AssignedFixture, taskId: string, { occurredAt, signalsAt, decisionAt, runningPlan = false }: { occurredAt: Date; signalsAt?: Date; decisionAt?: Date; runningPlan?: boolean }) {
  const operationId = crypto.randomUUID();
  const [claim] = await f.database.select().from(taskIssueClaims).where(eq(taskIssueClaims.taskId, taskId));
  const base = new Date("2026-11-26T09:00:00Z");
  await f.database.insert(taskOperations).values({ id: operationId, taskId, kind: "plan", state: runningPlan ? "running" : "succeeded", initiatedSessionId: crypto.randomUUID(), requesterUserId: claim!.operatorUserId!, sourceSnapshotId: claim!.sourceSnapshotId, inputHash: "a".repeat(64), baseTaskVersion: 1, sourceFormatVersion: 2, createdAt: base, updatedAt: runningPlan ? signalsAt : base, heartbeatAt: runningPlan ? signalsAt : null });
  await f.database.update(tasks).set({ planningOperationId: operationId }).where(eq(tasks.id, taskId));
  const [decision] = await f.database.insert(taskPlanningDecisions).values({ taskId, operationId, executionId: crypto.randomUUID(), requesterUserId: claim!.operatorUserId!, sourceSnapshotId: claim!.sourceSnapshotId, recommendedRoute: "tech_spec", selectedRoute: "tech_spec", decisionSource: "AI", complexity: "low", summary: "Resumo de teste", reasons: ["motivo"], uncertainties: [], sourceFormatVersion: 2, createdAt: decisionAt ?? base }).returning();
  const [session] = await f.database.insert(taskTerminalSessions).values({ taskId, projectId: f.project.id, userId: claim!.operatorUserId!, planningDecisionId: decision!.id, route: "tech_spec", requestKey: crypto.randomUUID(), checkoutPath: "/tmp/activity", dirty: false, openedAt: base, lastSignalAt: signalsAt ?? occurredAt, lastCaptureAt: signalsAt ?? occurredAt }).returning();
  await f.database.insert(taskTerminalEvents).values({ sessionId: session!.id, kind: "command", summary: "evento", occurredAt });
  await f.database.insert(taskTerminalMessages).values({ sessionId: session!.id, role: "assistant", content: "mensagem", occurredAt: base });
  await f.database.insert(taskWorktreeChoices).values({ taskId, mode: "checkout", chosenByUserId: f.u1.id, chosenAt: base });
  const [artifact] = await f.database.insert(taskArtifacts).values({ taskId, projectId: f.project.id, relativePath: "spec.md", latestVersion: 1 }).returning();
  await f.database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version: 1, skill: "spec-writer", content: "spec", sha256: "b".repeat(64), byteSize: 4, trigger: "stop", capturedAt: base });
  await f.database.insert(taskSessionPlans).values({ taskId, tasksFolder: "docs/specs/x", manifestVersion: 1, updatedBy: f.u1.id, updatedAt: base });
  await f.database.insert(taskRouteSwitches).values({ taskId, planningDecisionId: decision!.id, sessionId: session!.id, fromRoute: "tech_spec", toRoute: "direct_execution", summary: "Troca", reasons: ["motivo"], proposedAt: base });
  const [review] = await f.database.insert(taskReviewCycles).values({ taskId, projectId: f.project.id, hostId: "host", startedBy: f.u1.id, requestKey: crypto.randomUUID(), reviewerAgent: "codex", reviewerModel: "codex", reviewerEffort: "medium", executorAgent: "claude", executorModel: "claude", executorEffort: "medium", tasksFolder: "docs/specs/x", partial: false, startedAt: base, updatedAt: base }).returning();
  return { session: session!, decision: decision!, review: review!, operationId, artifactId: artifact!.id };
}

export async function seedProgressFile(f: AssignedFixture, input: { taskId: string; path: string; content: string; skill: string }) {
  const [artifact] = await f.database.insert(taskArtifacts).values({ taskId: input.taskId, projectId: f.project.id, relativePath: input.path, latestVersion: 1 }).returning();
  await f.database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version: 1, skill: input.skill, content: input.content, sha256: "c".repeat(64), byteSize: input.content.length, trigger: "stop", capturedAt: new Date("2026-11-27T10:00:00Z") });
}

export async function seedProgressTaskSet(f: AssignedFixture, taskId: string, statuses: string[]) {
  const folder = "docs/specs/activity";
  const ids = statuses.map((_, index) => `task_${String(index + 1).padStart(2, "0")}`);
  await seedProgressFile(f, { taskId, path: `${folder}/_tasks.md`, content: manifestWith({ ids }), skill: "spec-to-tasks" });
  for (const [index, status] of statuses.entries()) await seedProgressFile(f, { taskId, path: `${folder}/${ids[index]}.md`, content: taskFileWith({ status, minis: [status === "completed"] }), skill: "spec-to-tasks" });
}

export async function seedProgressSpec(f: AssignedFixture, input: { taskId: string; path: string; skill: string }) {
  await seedProgressFile(f, { ...input, content: "---\ntitle: Spec\n---\n" });
}

async function seedRunningSession(f: AssignedFixture, taskId: string, openedAt: Date) {
  const [claim] = await f.database.select().from(taskIssueClaims).where(eq(taskIssueClaims.taskId, taskId));
  const [operation] = await f.database.insert(taskOperations).values({ taskId, kind: "plan", state: "succeeded", initiatedSessionId: crypto.randomUUID(), requesterUserId: claim!.operatorUserId!, sourceSnapshotId: claim!.sourceSnapshotId, inputHash: "a".repeat(64), baseTaskVersion: 1, sourceFormatVersion: 2, createdAt: openedAt, updatedAt: openedAt }).returning();
  const [decision] = await f.database.insert(taskPlanningDecisions).values({ taskId, operationId: operation!.id, executionId: crypto.randomUUID(), requesterUserId: claim!.operatorUserId!, sourceSnapshotId: claim!.sourceSnapshotId, recommendedRoute: "direct_execution", selectedRoute: "direct_execution", decisionSource: "AI", complexity: "low", summary: "Resumo de volume", reasons: ["motivo"], uncertainties: [], sourceFormatVersion: 2, createdAt: openedAt }).returning();
  await f.database.insert(taskTerminalSessions).values({ taskId, projectId: f.project.id, userId: claim!.operatorUserId!, planningDecisionId: decision!.id, route: "direct_execution", requestKey: crypto.randomUUID(), checkoutPath: "/tmp/volume", dirty: false, openedAt, lastSignalAt: openedAt, status: "running" });
}

export async function seedSessionEvents(f: AssignedFixture, input: { taskIds: string[]; eventsPerSession: number; openedAt: Date }) {
  for (const taskId of input.taskIds) await seedRunningSession(f, taskId, input.openedAt);
  await f.database.execute(sql`insert into task_terminal_events (session_id, kind, summary, occurred_at) select s.id, 'command', 'evento', s.opened_at + make_interval(secs => g) from task_terminal_sessions s cross join generate_series(1, ${input.eventsPerSession}) g where s.project_id = ${f.project.id}`);
}

