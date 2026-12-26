import { afterEach, describe, expect, it, vi } from "vitest";
import { taskErrorMessage } from "../src/application/services/tasks/taskErrorMessage";
import { DrizzleAutomationSituationDao } from "../src/infra/database/dao/automation/drizzleAutomationSituationDao";
import { composedGuards, composedStepWorld, onReservation } from "./automation-composed-step-support";
import { automationRow } from "./automation-engine-support";
import { HOME_MACHINE, worldConfig } from "./automation-world-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

const UNPUBLISHED_REVIEWER = { agent: "codex" as const, model: "gpt-5-codex", effort: "high" };
const BREAK_TASK_SET = "update task_artifact_versions set content = 'sem tabela' where artifact_id in (select id from task_artifacts where task_id = new.task_id and relative_path like '%_tasks.md')";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

async function expectRefused(world: Awaited<ReturnType<typeof composedStepWorld>>, pauseReason: string) {
  await world.step.run();
  expect(await automationRow(world)).toMatchObject({ state: "paused", pauseCode: "work_changed", pauseReason, sequence: 1 });
  expect(await world.cycles()).toEqual([]);
}

describe("automation step guards", () => {
  it("V-11f does not read work state for an automation on another host", async () => {
    const world = await composedStepWorld({ stage: "review", hostId: "remote-host" });
    const read = vi.spyOn(DrizzleAutomationSituationDao.prototype, "read");
    await expect(composedGuards(world).read(world.automation as never)).resolves.toBeNull();
    expect(read).not.toHaveBeenCalled();
    await expect(composedGuards(world).read({ ...world.automation, hostId: HOME_MACHINE } as never)).resolves.toMatchObject({ route: "plan" });
  });

  it("V-11g pauses with P-9 when a stage service refuses its start", async () => {
    const config = { ...worldConfig, review: { ...worldConfig.review, reviewer: UNPUBLISHED_REVIEWER } };
    const world = await composedStepWorld({ stage: "review", config });
    await expectRefused(world, "O catálogo do Codex ainda não foi publicado.");
  });

  it.each(["task_set_unavailable", "plan_run_nothing_to_start"] as const)("V-11g pauses with the translated message, not the code %s, when the refusal has no field errors", async (reason) => {
    const breaks = reason === "task_set_unavailable";
    const world = await composedStepWorld({ stage: breaks ? "review" : "execution" }, breaks ? undefined : { items: null });
    if (breaks) await onReservation(world, BREAK_TASK_SET);
    await expectRefused(world, taskErrorMessage(reason));
    expect(taskErrorMessage(reason)).not.toBe(reason);
  });
});
