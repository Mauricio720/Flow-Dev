import { eq } from "drizzle-orm";
import { taskAcceptanceCriteria, taskArtifactVersions, taskArtifacts, taskReviewCycles, taskRouteSwitches, taskTerminalSessions } from "../src/infra/database/schema";
import { readApprovedPlanning } from "../src/infra/database/dao/terminal/terminalPromptSource";
import { reviewCycleWorld } from "./review-cycle-support";

export const DIRECT_CRITERIA_PATH = "docs/specs/login-sem-senha/criterios.md";
export const APPROVED_CONTENT = "# Critérios de aceite\n\n- CA-01 Login por link.\n";
const DECIDED_AT = new Date("2026-11-27T14:10:00Z");

type ReviewWorld = Awaited<ReturnType<typeof reviewCycleWorld>>;

export async function directReviewWorld() {
  return enableDirectRoute(await reviewCycleWorld());
}

export async function enableDirectRoute<T extends Pick<ReviewWorld, "setup" | "decisionId" | "clone">>(world: T) {
  const { database } = world.setup;
  const [session] = await database.insert(taskTerminalSessions).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, userId: world.setup.ownerId, planningDecisionId: world.decisionId, route: "tech_spec", requestKey: crypto.randomUUID(), checkoutPath: world.clone, dirty: false, status: "ended" }).returning();
  await database.insert(taskRouteSwitches).values({ taskId: world.setup.taskId, planningDecisionId: world.decisionId, sessionId: session!.id, fromRoute: "tech_spec", toRoute: "direct_execution", summary: "Mudança simples.", reasons: ["Escopo definido."], status: "confirmed", decidedByUserId: world.setup.ownerId, decidedAt: DECIDED_AT, decisionRequestKey: crypto.randomUUID() });
  const issueNumber = (await readApprovedPlanning(database, world.setup.taskId))!.issue.number;
  const approveCriteria = async (content = APPROVED_CONTENT) => {
    const [artifact] = await database.insert(taskArtifacts).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, relativePath: DIRECT_CRITERIA_PATH, latestVersion: 1 }).onConflictDoNothing().returning();
    await database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version: 1, skill: "direct-executor", sessionId: session!.id, content, sha256: "a".repeat(64), byteSize: content.length, trigger: "stop" });
    const [criteria] = await database.insert(taskAcceptanceCriteria).values({ taskId: world.setup.taskId, planningDecisionId: world.decisionId, sessionId: session!.id, path: DIRECT_CRITERIA_PATH, artifactId: artifact!.id, artifactVersion: 1, status: "approved", decidedByUserId: world.setup.ownerId, decidedAt: DECIDED_AT, decisionRequestKey: crypto.randomUUID() }).returning();
    return { criteriaId: criteria!.id, artifactId: artifact!.id };
  };
  const cycleRow = async (id: string) => (await database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, id)))[0]!;
  return { ...world, switchSessionId: session!.id, issueNumber, approveCriteria, cycleRow };
}
