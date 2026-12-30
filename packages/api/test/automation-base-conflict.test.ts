import { afterEach, describe, expect, it, vi } from "vitest";
import { TaskError } from "../src/application/services/tasks/taskErrors";
import { AutomationStepApply } from "../src/application/services/automation/automationStepApply";
import type { AutomationSituation } from "../src/application/services/automation/automationSituationTypes";
import { DrizzleAutomationSituationDao } from "../src/infra/database/dao/automation/drizzleAutomationSituationDao";
import { taskBaseIntegrations } from "../src/infra/database/schema";
import { publishedTask } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";
import { setChoice } from "./worktree-support";

afterEach(async () => { await closeTaskFixture(); });

const record = { id: "automation-1", revision: 2, sequence: 4, stage: "publication", stageRetries: 0, config: { roundLimit: 3, acceptCaveats: false }, state: "running" } as never;
const situation: AutomationSituation = { route: "plan", busy: false, needsAnswer: false, sessionId: null, execution: { state: "completed", tasksComplete: true, planRunning: false, verdict: "approved", sessionId: null, sessionStatus: null, failure: null, pauseReason: null, usageLimited: null, pauseCode: null, endedByOperator: false, startedAt: null, endedAt: new Date() }, review: null, qa: null, regression: null, publication: null, baseConflict: null };

describe("automation publication base conflict", () => {
  it("returns to decision making without pausing or consuming a retry", async () => {
    const transition = vi.fn(async () => ({ ...record, revision: 3 }));
    const pause = vi.fn();
    const retry = vi.fn();
    const apply = new AutomationStepApply({ automations: { transition } as never, actions: { apply: async () => { throw new TaskError("publication_base_conflict", { files: "src/a.ts" }); } } as never, guards: {} as never, pauser: { pause } as never, retry: { record: retry } as never, hostId: "host", now: () => new Date(), log: vi.fn() }, { report: vi.fn(), pause: vi.fn() } as never);
    await apply.run(record, { kind: "start", stage: "publication" }, situation);
    expect(pause).not.toHaveBeenCalled();
    expect(retry).not.toHaveBeenCalled();
  });
});

async function conflictOf(mode: "worktree" | "checkout" | null, results: ("conflict" | "current" | "unavailable")[]) {
  const setup = await publishedTask();
  await setChoice(setup, mode);
  const base = { taskId: setup.taskId, cycleId: null, round: null, publicationId: null, moment: "publication" as const, baseBranch: "main", baseSha: null, extraFiles: [], pullRequests: null, backupRef: null, mergedTree: null, failure: null };
  for (const [index, result] of results.entries()) await setup.database.insert(taskBaseIntegrations).values({ ...base, result, files: result === "conflict" ? [{ path: "src/a.ts", decision: null, reason: null }] : [], createdAt: new Date(Date.UTC(2026, 11, 29, 12, 0, index)) });
  return (await new DrizzleAutomationSituationDao(setup.database).read({ taskId: setup.taskId, projectId: setup.project.id })).baseConflict;
}

describe("automation base conflict reading", () => {
  it.each([
    ["without a worktree", "checkout", ["conflict"]],
    ["without any choice", null, ["conflict"]],
    ["followed by a current check", "worktree", ["conflict", "current"]],
    ["followed by a check that could not run", "worktree", ["conflict", "unavailable"]],
  ] as const)("V-08 ignores a conflict %s", async (_name, mode, results) => {
    expect(await conflictOf(mode, [...results])).toBeNull();
  });

  it("V-08 counts the conflict of the latest publication check of a worktree work", async () => {
    expect(await conflictOf("worktree", ["current", "conflict"])).toEqual({ files: ["src/a.ts"], at: new Date(Date.UTC(2026, 11, 29, 12, 0, 1)) });
  });
});
