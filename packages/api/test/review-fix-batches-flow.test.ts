import { afterEach, describe, expect, it } from "vitest";
import { asc, eq } from "drizzle-orm";
import { batchContinuePrompt, batchStartPrompt } from "../src/application/services/review/reviewPrompts";
import { taskReviewFixBatches, taskReviewFixLabels, taskTerminalMessages, taskTerminalSessions } from "../src/infra/database/schema";
import { cycleAtCurrentTime, tickUntil } from "./review-cycle-sessions-support";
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
const REPORT_TABLE = ["## Prompt de correção", "", "| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |", "| --- | --- | --- | --- | --- | --- |", "| 1 | backend | high | Endpoint | Serviço | — |", "| 2 | backend | medium | Cobertura | Teste | 1 |", "| 3 | refactor | low | Reduzir acoplamento | Módulo | 1 |"].join("\n");
const SINGLE_BATCH_REPORT = REPORT_TABLE.split("\n").slice(0, 5).join("\n");
const STAGE_PATH = `${FOLDER}/reviews/etapa.md`;
const EXECUTION = [
  { kind: "write_file" as const, path: STAGE_PATH, content: "etapa: review\nlote: 1\n" },
  { kind: "end_turn" as const },
  { kind: "wait_message" as const },
  { kind: "write_file" as const, path: STAGE_PATH, content: "etapa: review\nlote: 2\n" },
  { kind: "end_turn" as const },
  { kind: "wait_message" as const },
];

describe("review fix batch flow", () => {
  it("V-05a opens the chosen agent per label, continues same-label batches, and starts review after the final batch", async () => {
    let executionSession = 0;
    const world = await reviewCycleWorkerWorld([...reviewFixBatchReportScript(REPORT, REPORT_TABLE), { kind: "wait_message" }], () => executionSession++ === 0 ? EXECUTION : [{ kind: "write_file", path: STAGE_PATH, content: "etapa: review\nlote: 3\n" }, { kind: "end_turn" }, { kind: "wait_message" }], {}, {
      default: { agent: "claude", model: "opus", effort: "high" },
      byType: [{ type: "backend", choice: { agent: "claude", model: "opus", effort: "high" } }, { type: "refactor", choice: { agent: "claude", model: "sonnet", effort: "medium" } }],
    });
    const seen: unknown[] = [];
    try { await tickUntil(world, (current) => current.state === "reviewing" && current.round === 2, (current) => seen.push([current.state, current.round, current.failure, current.revision])); }
    catch (error) { console.info(JSON.stringify({ seen, logs: world.worker.log.entries.filter(({ event }) => event.startsWith("[review]")) })); throw error; }
    const sessions = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.reviewCycle.id)).orderBy(asc(taskTerminalSessions.openedAt));
    const executions = sessions.filter((session) => session.purpose === "review_execute");
    expect(executions).toHaveLength(2);
    expect(executions.map(({ agent, model, effort }) => [agent, model, effort])).toEqual([["claude", "opus", "high"], ["claude", "sonnet", "medium"]]);
    expect(await world.harness.context.readPrompt(executions[0]!.id)).toContain(batchStartPrompt({ reportPath: REPORT, batchNumber: 1 }));
    expect(await world.harness.context.readPrompt(executions[1]!.id)).toContain(batchStartPrompt({ reportPath: REPORT, batchNumber: 3 }));
    const messages = await world.setup.database.select().from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, executions[0]!.id));
    expect(messages.map(({ content }) => content).filter((content) => content.includes(batchContinuePrompt({ reportPath: REPORT, batchNumber: 2 })))).toHaveLength(1);
    const batches = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id)).orderBy(asc(taskReviewFixBatches.position));
    expect(batches.map(({ number, state }) => [number, state])).toEqual([[1, "done"], [2, "done"], [3, "done"]]);
    expect(world.worker.log.entries.filter(({ event }) => event.includes("batch_")).map(({ event, fields }) => [event, fields.number])).toEqual([["[review] batch_started", 1], ["[review] batch_finished", 1], ["[review] batch_started", 2], ["[review] batch_finished", 2], ["[review] batch_started", 3], ["[review] batch_finished", 3]]);
    expect(world.worker.log.entries.filter(({ event }) => event.startsWith("[review] batch_")).every(({ fields }) => typeof fields.durationMs === "number" && fields.durationMs >= 0)).toBe(true);
    await cycleAtCurrentTime(world.worker);
  });

  it("V-05c sends the same label's round-two batch to its existing session", async () => {
    const reviewScript = [
      ...reviewFixBatchReportScript(REPORT, SINGLE_BATCH_REPORT), { kind: "wait_message" as const },
      { kind: "write_file" as const, path: NEXT_REPORT, content: SINGLE_BATCH_REPORT },
      { kind: "write_file" as const, path: STAGE_PATH, content: `etapa: execute\nrelatorio: ${NEXT_REPORT}\n` },
      { kind: "end_turn" as const }, { kind: "wait_message" as const },
    ];
    const executeScript = [
      { kind: "write_file" as const, path: STAGE_PATH, content: "etapa: review\nlote: 1\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const },
      { kind: "write_file" as const, path: STAGE_PATH, content: "etapa: review\nlote: 1\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const },
    ];
    const world = await reviewCycleWorkerWorld(reviewScript, executeScript);
    await tickUntil(world, (current) => current.state === "reviewing" && current.round === 3);
    const batches = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id)).orderBy(asc(taskReviewFixBatches.round));
    expect(batches.map(({ round, state, sessionId }) => [round, state, sessionId])).toEqual([[1, "done", (await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.reviewCycle.id)))[1]!.id], [2, "done", (await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.reviewCycle.id)))[1]!.id]]);
    expect((await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.reviewCycle.id))).filter(({ purpose }) => purpose === "review_execute")).toHaveLength(1);
  });

  it("V-05d returns to an active session for a label that appeared earlier in the report", async () => {
    const report = REPORT_TABLE.replace("| 2 | backend | medium | Cobertura | Teste | 1 |", "| 2 | refactor | medium | Simplificar | Módulo | 1 |").replace("| 3 | refactor | low | Reduzir acoplamento | Módulo | 1 |", "| 3 | backend | low | Ajustar resposta | API | 2 |");
    let executionSession = 0;
    const executeScript = () => executionSession++ === 0 ? [
      { kind: "write_file" as const, path: STAGE_PATH, content: "etapa: review\nlote: 1\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const },
      { kind: "write_file" as const, path: STAGE_PATH, content: "etapa: review\nlote: 3\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const },
    ] : [{ kind: "write_file" as const, path: STAGE_PATH, content: "etapa: review\nlote: 2\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const }];
    const world = await reviewCycleWorkerWorld([...reviewFixBatchReportScript(REPORT, report), { kind: "wait_message" }], executeScript);
    await tickUntil(world, (current) => current.state === "reviewing" && current.round === 2);
    const executions = (await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.reviewCycle.id)).orderBy(asc(taskTerminalSessions.openedAt))).filter(({ purpose }) => purpose === "review_execute");
    const batches = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id)).orderBy(asc(taskReviewFixBatches.position));
    expect(executions).toHaveLength(2);
    expect(batches.map(({ label, sessionId, state }) => [label, sessionId, state])).toEqual([["backend", executions[0]!.id, "done"], ["refactor", executions[1]!.id, "done"], ["backend", executions[0]!.id, "done"]]);
  });

  it("V-06b creates an unchosen unknown label using the default agent choice", async () => {
    const databaseReport = REPORT_TABLE.replace("backend", "database").split("\n").slice(0, 5).join("\n");
    const executeScript = [{ kind: "write_file" as const, path: STAGE_PATH, content: "etapa: review\nlote: 1\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const }];
    const world = await reviewCycleWorkerWorld([...reviewFixBatchReportScript(REPORT, databaseReport), { kind: "wait_message" }], executeScript);
    await tickUntil(world, (current) => current.state === "reviewing" && current.round === 2);
    const [batch] = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id));
    const [label] = await world.setup.database.select().from(taskReviewFixLabels).where(eq(taskReviewFixLabels.cycleId, world.reviewCycle.id));
    const session = (await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.reviewCycle.id))).find(({ purpose }) => purpose === "review_execute");
    expect([batch?.label, label?.chosen, session?.agent, session?.model, session?.effort]).toEqual(["database", false, "claude", "sonnet", "high"]);
  });
});
