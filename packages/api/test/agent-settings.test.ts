import { describe, expect, it } from "vitest";
import { users } from "../src/infra/database/schema";
import { failureOf, planningCodex, setup } from "./agent-settings-support";

describe("projects.agentSettings", () => {
  it("V-08a lets an admin save the planning agent while the author keeps the default", async () => {
    const { state, project, caller } = await setup();
    const saved = await caller(state.admin.id).agentSettings.update({ projectId: project.id, ...planningCodex });
    expect(saved).toMatchObject({ agent: "planning", provider: "codex", version: 1, isDefault: false });
    const read = await caller(state.admin.id).agentSettings.get({ projectId: project.id });
    expect(read.agents.find((item) => item.agent === "issue_author")).toMatchObject({ isDefault: true, provider: "claude" });
    expect(read.catalog.codex).toEqual(["gpt-6.1-sol"]);
  });

  it("V-08b refuses a member and stores nothing", async () => {
    const { state, project, caller } = await setup();
    const error = await failureOf(caller(state.member.id).agentSettings.update({ projectId: project.id, ...planningCodex }));
    expect(error.code).toBe("FORBIDDEN");
    const read = await caller(state.admin.id).agentSettings.get({ projectId: project.id });
    expect(read.agents.every((item) => item.isDefault)).toBe(true);
  });

  it("V-08e shows a member both agents and hides the project from an outsider", async () => {
    const { state, project, caller } = await setup();
    expect((await caller(state.member.id).agentSettings.get({ projectId: project.id })).agents).toHaveLength(4);
    const [outsider] = await state.database.insert(users).values({ name: "Out", email: "out@test.invalid" }).returning();
    const error = await failureOf(caller(outsider!.id).agentSettings.get({ projectId: project.id }));
    expect(error.code).toBe("NOT_FOUND");
  });

  it("V-09c lets the admin save Skill Human without changing the other defaults", async () => {
    const { state, project, caller } = await setup();
    const saved = await caller(state.admin.id).agentSettings.update({ projectId: project.id, agent: "skill_human", provider: "codex", model: "gpt-6.1-sol", effort: "low", expectedVersion: 0 });
    expect(saved).toMatchObject({ agent: "skill_human", provider: "codex", model: "gpt-6.1-sol", effort: "low", version: 1 });
    const settings = await caller(state.admin.id).agentSettings.get({ projectId: project.id });
    expect(settings.agents.find((item) => item.agent === "issue_author")).toMatchObject({ provider: "claude", model: "sonnet", effort: "low", isDefault: true });
    expect(settings.agents.find((item) => item.agent === "planning")).toMatchObject({ provider: "claude", model: "sonnet", effort: "low", isDefault: true });
  });

  it("V-09d returns the default Claude choice for Skill Human when no setting exists", async () => {
    const { state, project, caller } = await setup();
    const settings = await caller(state.member.id).agentSettings.get({ projectId: project.id });
    expect(settings.agents.find((item) => item.agent === "skill_human")).toMatchObject({ provider: "claude", model: "sonnet", effort: "low", isDefault: true });
  });

  it("V-15d lets the admin save System Design without changing the other agents, and lets members read it", async () => {
    const { state, project, caller } = await setup();
    const saved = await caller(state.admin.id).agentSettings.update({ projectId: project.id, agent: "system_design", provider: "codex", model: "gpt-6.1-sol", effort: "high", expectedVersion: 0 });
    expect(saved).toMatchObject({ agent: "system_design", provider: "codex", model: "gpt-6.1-sol", effort: "high", version: 1 });
    const settings = await caller(state.member.id).agentSettings.get({ projectId: project.id });
    expect(settings.agents.map((agent) => agent.agent)).toEqual(["issue_author", "planning", "skill_human", "system_design"]);
    expect(settings.agents.filter((agent) => agent.agent !== "system_design").every((agent) => agent.isDefault)).toBe(true);
    expect(settings.agents.find((agent) => agent.agent === "system_design")).toMatchObject({ provider: "codex", model: "gpt-6.1-sol", effort: "high", isDefault: false });
  });

  it("V-08h rejects an effort outside low, medium and high at the input schema", async () => {
    const { state, project, caller } = await setup();
    const error = await failureOf(caller(state.admin.id).agentSettings.update({ projectId: project.id, ...planningCodex, effort: "max" as never }));
    expect(error.code).toBe("BAD_REQUEST");
  });

  it("rejects a model from another provider with the catalog message", async () => {
    const { state, project, caller } = await setup();
    const error = await failureOf(caller(state.admin.id).agentSettings.update({ projectId: project.id, ...planningCodex, provider: "claude" }));
    expect(error).toMatchObject({ code: "BAD_REQUEST", message: "Escolha um modelo e um esforço disponíveis para este provedor." });
  });

  it("V-08k answers a stale version with CONFLICT and the conflict reason", async () => {
    const { state, project, caller } = await setup();
    await caller(state.admin.id).agentSettings.update({ projectId: project.id, ...planningCodex });
    const error = await failureOf(caller(state.admin.id).agentSettings.update({ projectId: project.id, ...planningCodex, effort: "high" }));
    expect(error.code).toBe("CONFLICT");
    expect(error.message).toBe("A configuração mudou desde que você abriu a página. Recarregue para ver a versão atual.");
    expect(error.cause).toMatchObject({ reason: "agent_settings_conflict" });
  });

  it("B-09 refuses the write once the admin designation is gone", async () => {
    const { state, project, caller } = await setup();
    await state.permissions.replaceAdmins([]);
    const error = await failureOf(caller(state.admin.id).agentSettings.update({ projectId: project.id, ...planningCodex }));
    expect(error.code).toBe("FORBIDDEN");
  });
});
