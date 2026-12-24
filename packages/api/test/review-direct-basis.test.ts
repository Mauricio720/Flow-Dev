import { afterEach, describe, expect, it } from "vitest";
import { ReviewMessenger } from "../src/application/services/review/reviewMessenger";
import { executeContinuation, reviewContinuation, reviewInitialPrompt } from "../src/application/services/review/reviewPrompts";
import { FEATURE_TESTS_RULE } from "../src/application/services/terminal/featureTestsRule";
import { withDirectContract } from "../src/application/services/review/reviewDirectContract";
import { DrizzleReviewContractSource } from "../src/infra/database/dao/review/drizzleReviewContractSource";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { taskArtifactVersions } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { reviewInput } from "./review-cycle-support";
import { APPROVED_CONTENT, DIRECT_CRITERIA_PATH, directReviewWorld } from "./review-direct-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function criteriaCycle() {
  const world = await directReviewWorld();
  const { artifactId } = await world.approveCriteria();
  const view = await world.service.start(reviewInput(world));
  const cycle = (await new DrizzleReviewCycleDao(world.setup.database).findLatest(world.setup.taskId))!;
  return { world, artifactId, view, cycle, contracts: new DrizzleReviewContractSource(world.setup.database) };
}

describe("direct review contract", () => {
  it("V-09c delivers the approved captured version even after the checkout rewrote the criteria", async () => {
    const { world, artifactId, cycle, contracts } = await criteriaCycle();
    await world.setup.database.insert(taskArtifactVersions).values({ artifactId, version: 2, skill: "direct-executor", sessionId: world.switchSessionId, content: "# Regravado depois\n", sha256: "b".repeat(64), byteSize: 18, trigger: "stop" });
    const prompt = await withDirectContract({ contracts, cycle, role: "review", content: reviewInitialPrompt({ folder: cycle.tasksFolder, partial: false, basis: cycle.basis }) });
    expect(prompt).toContain(`Critérios aprovados (${DIRECT_CRITERIA_PATH}, versão 1):\n\n${APPROVED_CONTENT}`);
    expect(prompt).not.toContain("Regravado depois");
    expect(prompt).toMatch(new RegExp(`Issue #${world.issueNumber} — `));
  });

  it("V-09d keeps the contract on review continuations and the criteria rule on executions", async () => {
    const { cycle, contracts, world } = await criteriaCycle();
    const sent: Array<{ sessionId: string; content: string }> = [];
    const messenger = new ReviewMessenger({ messages: { send: async (message) => { sent.push(message); return { created: true }; } }, now: () => new Date(), log: { info: () => undefined, error: () => undefined }, contracts });
    await messenger.send({ cycle, role: "review", sessionId: world.switchSessionId, content: reviewContinuation({ folder: cycle.tasksFolder, partial: false, basis: cycle.basis }), round: 2, startedAt: new Date() });
    const execution = executeContinuation({ folder: cycle.tasksFolder, reportPath: `${cycle.tasksFolder}/reviews/review-001.md`, basis: cycle.basis });
    await messenger.send({ cycle, role: "execute", sessionId: world.switchSessionId, content: execution, round: 2, startedAt: new Date() });
    expect(sent[0]!.content).toContain(APPROVED_CONTENT);
    expect(sent[1]!.content).toBe(execution);
    expect(execution.endsWith(`Não altere os critérios. ${FEATURE_TESTS_RULE}`)).toBe(true);
  });
});
