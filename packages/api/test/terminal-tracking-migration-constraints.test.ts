import { afterEach, describe, expect, it } from "vitest";
import { taskArtifactVersions, taskArtifacts, taskTerminalEvents, taskTerminalSessions, tasks } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { artifactWorld, sessionValues, versionValues, world } from "./terminal-tracking-support";
import { eq } from "drizzle-orm";

afterEach(closeTaskFixture);

const MAX_BYTES = 1_048_576;

describe("0047 terminal tracking migration constraints", () => {
  it("MIG-b rejects a status, kind, trigger, summary or size outside the checks", async () => {
    const { setup, session, artifact } = await artifactWorld();
    await expect(setup.database.update(taskTerminalSessions).set({ status: "paused" })).rejects.toThrow();
    const event = { sessionId: session.id, kind: "started", summary: "ok" };
    await expect(setup.database.insert(taskTerminalEvents).values({ ...event, kind: "output" })).rejects.toThrow();
    await expect(setup.database.insert(taskTerminalEvents).values({ ...event, summary: "x".repeat(501) })).rejects.toThrow();
    await setup.database.insert(taskTerminalEvents).values({ ...event, summary: "x".repeat(500) });
    await expect(setup.database.insert(taskArtifactVersions).values(versionValues(artifact.id, { trigger: "manual" }))).rejects.toThrow();
    await expect(setup.database.insert(taskArtifactVersions).values(versionValues(artifact.id, { byteSize: MAX_BYTES + 1 }))).rejects.toThrow();
    await expect(setup.database.insert(taskArtifactVersions).values(versionValues(artifact.id, { version: 0 }))).rejects.toThrow();
    await setup.database.insert(taskArtifactVersions).values(versionValues(artifact.id, { byteSize: MAX_BYTES }));
  });

  it("MIG-c rejects a repeated artifact path, artifact version or session token", async () => {
    const { setup, decisionId, artifact } = await artifactWorld();
    await expect(setup.database.insert(taskArtifacts).values({ taskId: setup.taskId, projectId: setup.project.id, relativePath: "docs/spec.md" })).rejects.toThrow();
    await setup.database.insert(taskArtifactVersions).values(versionValues(artifact.id));
    await expect(setup.database.insert(taskArtifactVersions).values(versionValues(artifact.id))).rejects.toThrow();
    await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { tokenHash: "h".repeat(64) }));
    await expect(setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { tokenHash: "h".repeat(64) }))).rejects.toThrow();
  });

  it("MIG-d cascades events, artifacts and versions and nulls the version session", async () => {
    const { setup, session, artifact } = await artifactWorld();
    await setup.database.insert(taskTerminalEvents).values({ sessionId: session.id, kind: "started", summary: "ok" });
    await setup.database.insert(taskArtifactVersions).values(versionValues(artifact.id, { sessionId: session.id }));
    await setup.database.delete(taskTerminalSessions).where(eq(taskTerminalSessions.id, session.id));
    expect(await setup.database.select().from(taskTerminalEvents)).toHaveLength(0);
    const [version] = await setup.database.select().from(taskArtifactVersions);
    expect(version!.sessionId).toBeNull();
    await setup.database.delete(taskArtifacts).where(eq(taskArtifacts.id, artifact.id));
    expect(await setup.database.select().from(taskArtifactVersions)).toHaveLength(0);
  });

  it("MIG-d cascades the artifacts of a deleted task", async () => {
    const { setup } = await world();
    const otherTaskId = crypto.randomUUID();
    await setup.database.insert(tasks).values({ id: otherTaskId, projectId: setup.project.id, authorUserId: setup.ownerId, repositoryId: "202", repositoryNodeId: "R_202", status: "draft_ready", version: 1, title: "Outra" });
    await setup.database.insert(taskArtifacts).values({ taskId: otherTaskId, projectId: setup.project.id, relativePath: "docs/other.md" });
    await setup.database.delete(tasks).where(eq(tasks.id, otherTaskId));
    expect(await setup.database.select().from(taskArtifacts).where(eq(taskArtifacts.taskId, otherTaskId))).toHaveLength(0);
  });
});
