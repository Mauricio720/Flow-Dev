import { afterEach, describe, expect, it } from "vitest";
import { TaskError } from "../src/application/services/tasks/taskErrors";
import { realPublicationFixture, startFixture } from "./publication-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders, readSessionPrompt } from "./terminal-support";

const input = { taskId: "task-42", projectId: "project-1", actorId: "operator", requestKey: "request-1", baseBranch: "development", choice: { agent: "claude", model: "opus", effort: "max" } } as const;

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("PublicationService.start", () => {
  it("records a publishing attempt, attaches its publish session, and returns the session ID", async () => {
    const fixture = startFixture();
    const view = await fixture.service.start(input);
    expect(view).toMatchObject({ state: "publishing", branch: "flow/issue-42", baseBranch: "development", reference: "closes", sessionId: "session-1" });
    expect(fixture.records).toHaveLength(1);
    expect(fixture.events).toMatchObject([{ publicationId: fixture.records[0]!.id, taskId: "task-42", sessionId: "session-1", agent: "claude", branchCreated: false }]);
  });

  it("returns an existing request and rejects another active attempt", async () => {
    const fixture = startFixture();
    const first = await fixture.service.start(input);
    expect((await fixture.service.start(input)).id).toBe(first.id);
    await expect(fixture.service.start({ ...input, requestKey: "request-2" })).rejects.toMatchObject({ reason: "publication_unavailable", fieldErrors: { blockReason: "publishing" } });
    expect(fixture.records).toHaveLength(1);
  });

  it("allows only one concurrent start with different request keys", async () => {
    const fixture = startFixture();
    const results = await Promise.allSettled([fixture.service.start(input), fixture.service.start({ ...input, requestKey: "request-2" })]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toMatchObject([{ reason: { reason: "publication_unavailable", fieldErrors: { blockReason: "publishing" } } }]);
    expect(fixture.records).toHaveLength(1);
  });

  it("stores launch failures as blocked with the localized reason", async () => {
    const fixture = startFixture({ launchFailure: "runtime indisponível" });
    const view = await fixture.service.start(input);
    expect(view).toMatchObject({ state: "blocked", reason: "Não foi possível abrir a sessão de publicação: runtime indisponível" });
    expect(fixture.records).toHaveLength(1);
  });

  it("localizes TaskError launch failures and logs the finish", async () => {
    const fixture = startFixture({ launchFailure: new TaskError("session_service_offline") });
    const view = await fixture.service.start(input);
    expect(view.reason).toContain("O serviço de sessões do Flow Dev não está rodando");
    expect(view.reason).not.toContain("session_service_offline");
    expect(fixture.events).toMatchObject([{ state: "blocked", reason: "launch_failed" }]);
  });

  it("retries a blocked attempt with a new base and agent while preserving its history", async () => {
    const fixture = startFixture();
    const first = await fixture.service.start(input);
    await fixture.publications.finish({ id: first.id, revision: 1, state: "blocked", prUrl: null, reason: "gh auth login", report: null, at: new Date("2026-11-28T11:01:00Z") });
    const retry = await fixture.service.start({ ...input, requestKey: "request-3", baseBranch: "main", choice: { agent: "codex", model: "gpt-5", effort: "high" } });
    expect(retry).toMatchObject({ state: "publishing", baseBranch: "main", choice: { agent: "codex", model: "gpt-5", effort: "high" } });
    expect(fixture.records).toHaveLength(2);
    expect(fixture.records[0]).toMatchObject({ state: "blocked", reason: "gh auth login" });
  });

  it("rejects an invalid base before creating a publication", async () => {
    const fixture = startFixture();
    await expect(fixture.service.start({ ...input, baseBranch: "flow/issue-42" })).rejects.toBeInstanceOf(TaskError);
    expect(fixture.records).toHaveLength(0);
  });

  it("V-03a creates a database publication and opens a publish session in a real worktree", async () => {
    const fixture = await realPublicationFixture();
    const sessionInput = { taskId: fixture.work.setup.taskId, projectId: fixture.work.setup.project.id, actorId: fixture.work.setup.ownerId, requestKey: crypto.randomUUID(), baseBranch: "main", choice: { agent: "claude" as const, model: "opus", effort: "max" } };
    const view = await fixture.service.start(sessionInput);
    expect(view).toMatchObject({ state: "publishing", reason: null, branch: "flow/issue-41", reference: "closes", sessionId: expect.any(String) });
    const record = await fixture.service.stage({ taskId: sessionInput.taskId, projectId: sessionInput.projectId });
    expect(record.latest).toMatchObject({ id: view.id, sessionId: view.sessionId, state: "publishing" });
    expect(view.sessionId).not.toBeNull();
    const prompt = await readSessionPrompt(fixture.harness.state, view.sessionId!);
    expect(prompt).toContain("/flow-dev:flow-pull-request Publique o trabalho da Issue #41.");
    expect(prompt).toContain("Relatório: .flow-spec/publicacao/");
  });
});
