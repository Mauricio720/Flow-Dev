import { afterEach, describe, expect, it } from "vitest";
import type { IssueReceipt } from "../src/application/github/issueGateway";
import { RepositoryUnavailableError } from "../src/application/github/repositoryErrors";
import { PublicationReconciler } from "../src/application/services/tasks/publicationReconciler";
import { TaskPublicationController } from "../src/controllers/taskPublicationController";
import { DrizzleTaskPublicationDao } from "../src/infra/database/dao/tasks/drizzleTaskPublicationDao";
import { createTasksRouter } from "../src/routers/tasks";
import { publicationCase } from "./task-publication-case";

const CONFIRMATION_MS = 121_000;
const receipt: IssueReceipt = { issueId: "4101", nodeId: "ISSUE41", number: 41, url: "https://github.com/acme/private/issues/41", repositoryId: "202", publisherGithubId: "88", assigneeGithubIds: ["88"], createdAt: "2026-10-01T12:00:00.000Z" };
let close: (() => Promise<void>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });

async function uncertainCase(input: { find: () => Promise<IssueReceipt | null>; elapsedMs?: number }) {
  const scenario = await publicationCase({ creation: { status: "uncertain", reason: "delivery_unknown" }, board: { statuses: ["backlog", "ready"] } });
  close = scenario.close;
  const publications = new DrizzleTaskPublicationDao(scenario.state.database);
  const clock = () => new Date(Date.now() + (input.elapsedMs ?? 0));
  const reconciler = new PublicationReconciler({ tasks: scenario.taskDao, publications, repositories: scenario.access, issues: { find: input.find }, readyAssignment: scenario.readyAssignment, clock });
  const controller = new TaskPublicationController(scenario.taskDao, publications, scenario.access, scenario.github, undefined, undefined, reconciler);
  const caller = createTasksRouter(undefined, controller).createCaller({ principal: { userId: scenario.state.member.id, sessionId: scenario.sessionId }, requestId: "reconcile" });
  const scope = { projectId: scenario.project.id, taskId: scenario.taskId };
  const publish = async (expectedVersion: number) => {
    const preview = await caller.preview({ ...scope, revisionId: scenario.revisionId });
    return caller.publish({ ...scope, requestKey: crypto.randomUUID(), expectedVersion, revisionId: scenario.revisionId, repositoryId: "202", previewHash: preview.previewHash, assignToSelf: true });
  };
  await publish(7);
  await scenario.worker.tick();
  const check = () => caller.reconcilePublication({ ...scope, requestKey: crypto.randomUUID(), expectedVersion: 9 });
  return { ...scenario, scope, publish, check };
}

describe("uncertain publication reconciliation with PostgreSQL", () => {
  it("publishes the task when the Issue exists on GitHub", async () => {
    const scenario = await uncertainCase({ find: async () => receipt });
    await expect(scenario.check()).resolves.toMatchObject({ status: "published" });
    await expect(scenario.taskDao.publication(scenario.taskId)).resolves.toMatchObject({ issueNumber: 41 });
    expect(scenario.calls.boardPlacements).toBe(1);
    expect(scenario.calls.create).toBe(1);
  });

  it("returns the draft for a new publication when the Issue does not exist", async () => {
    const scenario = await uncertainCase({ find: async () => null, elapsedMs: CONFIRMATION_MS });
    await expect(scenario.check()).resolves.toMatchObject({ status: "draft_ready", version: 10 });
    await expect(scenario.taskDao.findScoped(scenario.project.id, scenario.taskId)).resolves.toMatchObject({ lastError: "publication_not_created", activeOperationId: null });
    await expect(scenario.publish(10)).resolves.toMatchObject({ status: "publishing" });
  });

  it("keeps creation locked while the absence is too recent to trust", async () => {
    const scenario = await uncertainCase({ find: async () => null });
    await expect(scenario.check()).resolves.toMatchObject({ status: "publication_uncertain", version: 9 });
  });

  it("keeps creation locked when GitHub cannot be read", async () => {
    const scenario = await uncertainCase({ find: async () => { throw new RepositoryUnavailableError(); }, elapsedMs: CONFIRMATION_MS });
    await expect(scenario.check()).rejects.toMatchObject({ cause: { reason: "provider_unavailable" } });
    await expect(scenario.taskDao.findScoped(scenario.project.id, scenario.taskId)).resolves.toMatchObject({ status: "publication_uncertain" });
  });
});
