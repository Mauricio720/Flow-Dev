import { afterEach, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { batchContinuePrompt, batchStartPrompt } from "../src/application/services/review/reviewPrompts";
import { taskTerminalMessages, taskTerminalSessions } from "../src/infra/database/schema";
import { tickUntil } from "./review-cycle-sessions-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { FOLDER } from "./plan-support";
import { reviewCycleWorkerWorld, reviewFixBatchReportScript } from "./review-cycle-world";

afterEach(async () => {
  await closeTaskFixture();
  await cleanupTerminalFolders();
});

const REPORT = `${FOLDER}/reviews/review-004.md`;
const NEXT_REPORT = `${FOLDER}/reviews/review-005.md`;
const STAGE = `${FOLDER}/reviews/etapa.md`;
const TWO_BATCHES = ["## Prompt de correção", "", "| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |", "| --- | --- | --- | --- | --- | --- |", "| 1 | backend | high | API | Endpoint | — |", "| 2 | backend | medium | Cobertura | Teste | 1 |"].join("\n");

function batchTurn(batch: number) {
  return [{ kind: "write_file" as const, path: STAGE, content: `etapa: review\nlote: ${batch}\n` }, { kind: "end_turn" as const }, { kind: "wait_message" as const }];
}

describe("review fix batches in the second round", () => {
  it("V-05e sends the second same-label batch when the first one reused the current session", async () => {
    const reviewScript = [
      ...reviewFixBatchReportScript(REPORT, TWO_BATCHES), { kind: "wait_message" as const },
      { kind: "write_file" as const, path: NEXT_REPORT, content: TWO_BATCHES },
      { kind: "write_file" as const, path: STAGE, content: `etapa: execute\nrelatorio: ${NEXT_REPORT}\n` },
      { kind: "end_turn" as const }, { kind: "wait_message" as const },
    ];
    const world = await reviewCycleWorkerWorld(reviewScript, [1, 2, 1, 2].flatMap(batchTurn));
    await tickUntil(world, (current) => current.state === "reviewing" && current.round === 3);
    const executions = await world.setup.database.select().from(taskTerminalSessions).where(and(eq(taskTerminalSessions.reviewCycleId, world.reviewCycle.id), eq(taskTerminalSessions.purpose, "review_execute")));
    expect(executions).toHaveLength(1);
    const messages = await world.setup.database.select().from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, executions[0]!.id));
    const sent = (prompt: string) => messages.filter(({ content }) => content.includes(prompt)).length;
    expect(sent(batchStartPrompt({ reportPath: NEXT_REPORT, batchNumber: 1 }))).toBe(1);
    expect(sent(batchContinuePrompt({ reportPath: NEXT_REPORT, batchNumber: 2 }))).toBe(1);
  });
});
