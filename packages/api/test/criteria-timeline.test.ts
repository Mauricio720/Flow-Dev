import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { DrizzleCriteriaDao } from "../src/infra/database/dao/terminal/drizzleCriteriaDao";
import { taskAcceptanceCriteria, taskArtifactVersions, taskArtifacts, taskTerminalMessages, taskTerminalSessions, users } from "../src/infra/database/schema";
import { openedFlowDevSession, setStatus } from "./session-interaction-support";
import { at } from "./session-timeline-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { versionValues } from "./terminal-tracking-support";
import { CRITERIA_PATH, CRITERIA_V1 } from "./criteria-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const BLOCK = `\`\`\`flow-dev-criterios\narquivo: ${CRITERIA_PATH}\n\`\`\``;

async function timelineWorld() {
  const world = await openedFlowDevSession();
  const { setup, sessionId } = world;
  await setup.database.update(users).set({ displayName: "Ana" }).where(eq(users.id, setup.ownerId));
  const [session] = await setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, sessionId));
  const [artifact] = await setup.database.insert(taskArtifacts).values({ taskId: setup.taskId, projectId: setup.project.id, relativePath: CRITERIA_PATH, latestVersion: 1 }).returning();
  await setup.database.insert(taskArtifactVersions).values(versionValues(artifact!.id, { content: CRITERIA_V1, sessionId, skill: "direct-executor" }));
  const proposedAt = at(0);
  await setup.database.insert(taskTerminalMessages).values({ sessionId, role: "assistant", content: `Gravei os critérios.\n\n${BLOCK}`, occurredAt: new Date(proposedAt.getTime() - 1_000) });
  const [criteria] = await setup.database.insert(taskAcceptanceCriteria).values({ taskId: setup.taskId, planningDecisionId: session!.planningDecisionId, sessionId, path: CRITERIA_PATH, artifactId: artifact!.id, artifactVersion: 1, proposedAt }).returning();
  const read = (after?: string) => world.harness.caller.session.timeline({ ...world.scope, after });
  return { ...world, artifactId: artifact!.id, criteria: criteria!, proposedAt, read };
}

describe("acceptance criteria in the session timeline", () => {
  it("V-04a shows the captured v1 next to the assistant text without the block, even after the file is captured again", async () => {
    const world = await timelineWorld();
    await world.setup.database.insert(taskArtifactVersions).values(versionValues(world.artifactId, { version: 2, content: "# Regravado\n", sessionId: world.sessionId }));
    const page = await world.read();
    expect(page.entries.slice(-2)).toMatchObject([{ type: "message", role: "assistant", content: "Gravei os critérios." }, { type: "acceptance_criteria", id: world.criteria.id, at: world.proposedAt.toISOString(), criteria: { path: CRITERIA_PATH, version: 1, markdown: CRITERIA_V1, state: "pending", decidedBy: null, adjustment: null } }]);
    expect(await new DrizzleCriteriaDao(world.setup.database).capturedContent(world.criteria)).toBe(CRITERIA_V1);
  });

  it("refreshes the card after a decision and expires a pending card when the session ends", async () => {
    const world = await timelineWorld();
    const first = await world.read();
    const decidedAt = at(5);
    await world.setup.database.update(taskAcceptanceCriteria).set({ status: "adjust_requested", adjustment: "inclua o caso de e-mail inválido", decidedByUserId: world.setup.ownerId, decidedAt, decisionRequestKey: crypto.randomUUID() }).where(eq(taskAcceptanceCriteria.id, world.criteria.id));
    const refreshed = await world.read(first.cursor);
    expect(refreshed.entries.filter((entry) => entry.type === "acceptance_criteria")).toMatchObject([{ criteria: { state: "adjust_requested", decidedBy: "Ana", decidedAt: decidedAt.toISOString(), adjustment: "inclua o caso de e-mail inválido" } }]);
    await world.setup.database.update(taskAcceptanceCriteria).set({ status: "pending", adjustment: null, decidedByUserId: null, decidedAt: null, decisionRequestKey: null }).where(eq(taskAcceptanceCriteria.id, world.criteria.id));
    await setStatus(world.setup, world.sessionId, "ended");
    expect((await world.read()).entries.find((entry) => entry.type === "acceptance_criteria")).toMatchObject({ criteria: { state: "expired" } });
  });
});
