import { execFileSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";
import { AGENT, automationRows, automationWorld, TASK_IDS, worldConfig } from "./automation-world-support";
import { directAutomationWorld } from "./automation-direct-world-support";
import { closeTaskFixture } from "./task-api-support";
import { projectLocalCheckouts } from "../src/infra/database/schema";
import { cleanupTerminalFolders } from "./terminal-support";

const branchesOf = (cwd: string) => execFileSync("git", ["branch", "--list", "--all"], { cwd, encoding: "utf8" });
const withQa = { ...worldConfig, qa: { qa: AGENT, executor: AGENT } };
const retired = { agent: "claude", model: "retired", effort: "max" };

describe("automation start against the real work", () => {
  afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

  it.each([
    ["a task outside the sessions", [{ taskIds: ["task_01", "task_02"] }, { taskIds: ["task_03"] }], "Distribua todas as tarefas nas sessões do plano. Falta: 04."],
    ["no plan", null, "Distribua todas as tarefas nas sessões do plano. Falta: 01, 02, 03, 04."],
    ["an empty session", [{ taskIds: TASK_IDS }, { taskIds: [] }], expect.stringContaining("2")],
  ])("V-02e refuses %s without saving anything", async (_name, items, message) => {
    const world = await automationWorld({ items });
    await expect(world.start()).rejects.toMatchObject({ reason: "automation_unavailable", fieldErrors: { message } });
    expect(await automationRows(world)).toEqual([]);
  });

  it.each([
    ["the QA model out of the catalog", { ...withQa, qa: { qa: retired, executor: AGENT } }, "choice_invalid", { field: "qa.qa" }],
    ["a fix choice by type out of the catalog", { ...worldConfig, review: { reviewer: AGENT, fixes: { default: AGENT, byType: [{ type: "backend", choice: retired }] } } }, "choice_invalid", { field: "review.fixes", type: "backend" }],
    ["a malformed base", { ...worldConfig, publication: { choice: AGENT, baseBranch: "bad..name" } }, "publication_base_invalid", { field: "publication.baseBranch" }],
    ["the publication branch as base", { ...worldConfig, publication: { choice: AGENT, baseBranch: "flow/issue-41" } }, "publication_base_invalid", { field: "publication.baseBranch" }],
    ["an empty base", { ...worldConfig, publication: { choice: AGENT, baseBranch: "" } }, "automation_config_invalid", { field: "publication.baseBranch", message: "Informe a base do PR." }],
    ["a base over 255 characters", { ...worldConfig, publication: { choice: AGENT, baseBranch: "a".repeat(256) } }, "automation_config_invalid", { field: "publication.baseBranch", message: "A base do PR deve ter no máximo 255 caracteres." }],
    ["a missing review stage on a plan", { ...worldConfig, review: null }, "automation_config_invalid", { field: "review" }],
  ])("V-02f refuses %s with its field", async (_name, config, reason, fieldErrors) => {
    const world = await automationWorld();
    const branches = branchesOf(world.clone);
    await expect(world.start({ config })).rejects.toMatchObject({ reason, fieldErrors });
    expect(await automationRows(world)).toEqual([]);
    expect(branchesOf(world.clone)).toEqual(branches);
  });

  it("V-02f refuses a start without a linked clone and saves nothing", async () => {
    const world = await automationWorld();
    await world.setup.database.delete(projectLocalCheckouts);
    await expect(world.start()).rejects.toMatchObject({ reason: "checkout_missing" });
    expect(await automationRows(world)).toEqual([]);
  });

  it("V-02f refuses a missing tool with the field of the first stage that needs it", async () => {
    const world = await automationWorld({ missingTools: ["claude"] });
    await expect(world.start()).rejects.toMatchObject({ reason: "claude_unavailable", fieldErrors: { field: "review.reviewer" } });
    expect(await automationRows(world)).toEqual([]);
  });

  it("V-02f refuses a review stage on direct execution", async () => {
    const world = await directAutomationWorld({ criteria: false });
    await expect(world.start({ config: worldConfig })).rejects.toMatchObject({ reason: "automation_unavailable" });
    const pending = await directAutomationWorld();
    await expect(pending.approveAndStart({ config: worldConfig })).rejects.toMatchObject({ reason: "automation_config_invalid", fieldErrors: { field: "review" } });
    expect(await automationRows(pending)).toEqual([]);
  });

  it("V-02f accepts the limits 1 and 10 and refuses 0 and 11", async () => {
    const world = await automationWorld();
    for (const roundLimit of [0, 11]) expect(() => world.startInput({ config: { ...worldConfig, roundLimit } })).toThrow();
    for (const roundLimit of [1, 10]) expect(() => world.startInput({ config: { ...worldConfig, roundLimit } })).not.toThrow();
  });
});
