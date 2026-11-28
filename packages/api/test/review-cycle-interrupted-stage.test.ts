import { afterEach, describe, expect, it } from "vitest";
import { DrizzleSessionControlDao } from "../src/infra/database/dao/terminal/drizzleSessionControlDao";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";
import { executeInitialPrompt } from "../src/application/services/review/reviewPrompts";
import { cycle, sendMessage } from "./session-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { reviewCycleWorkerWorld } from "./review-cycle-world";
import { advance, cycleAtCurrentTime, INTERRUPTED_REASON, OPERATOR_MESSAGE, REPORT_004, row, sessions, WAIT } from "./review-cycle-sessions-support";
import { FOLDER } from "./plan-support";

const STAGE_PATH = `${FOLDER}/reviews/etapa.md`;
const REVIEW_INTERRUPTED_AFTER_STAGE: ScriptStep[] = [{ kind: "write_file", path: REPORT_004, content: "Relatório" }, { kind: "write_file", path: STAGE_PATH, content: `etapa: execute\nrelatorio: ${REPORT_004}\n` }, { kind: "wait_message" }, { kind: "wait_message" }, { kind: "end_turn" }, { kind: "wait_message" }];

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("ReviewCycleStep interrupted after writing the stage", () => {
  it("keeps the stage written before the interruption and hands over once the reviewer turn ends", async () => {
    const world = await reviewCycleWorkerWorld(REVIEW_INTERRUPTED_AFTER_STAGE, WAIT);
    await cycle(world.worker);
    await advance(world.worker);
    await cycleAtCurrentTime(world.worker);
    const reviewing = await row(world);
    await new DrizzleSessionControlDao(world.setup.database).requestInterrupt(reviewing.reviewSessionId!, world.worker.clock.now());
    await cycle(world.worker);
    expect(await row(world)).toMatchObject({ state: "failed", failure: INTERRUPTED_REASON });
    await sendMessage(world.worker, reviewing.reviewSessionId!, OPERATOR_MESSAGE);
    await advance(world.worker);
    await sendMessage(world.worker, reviewing.reviewSessionId!, OPERATOR_MESSAGE);
    await advance(world.worker);
    const handedOver = await row(world);
    expect(handedOver).toMatchObject({ state: "executing", stepRole: "execute", round: 1, failure: null });
    const execution = (await sessions(world)).find(({ purpose }) => purpose === "review_execute")!;
    expect(await world.harness.context.readPrompt(execution.id)).toBe(executeInitialPrompt({ folder: FOLDER, reportPath: REPORT_004 }));
  });
});
