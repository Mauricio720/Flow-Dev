import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { qaCaveatsPrompt } from "../src/application/services/review/cycleProfiles/qaPrompts";
import { reviewOpenRequestKey } from "../src/application/services/review/reviewRequestKeys";
import { qaCycleWorkerWorld } from "./qa-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("tasks.qa request", () => {
  it("V-05f applies fix from caveats in the same round and opens the QA executor prompt", async () => {
    const world = await qaCycleWorkerWorld(({ purpose }) => purpose === "qa_execute" ? [{ kind: "wait_message" }] : [{ kind: "wait_message" }]);
    await world.setup.database.update(taskReviewCycles).set({ state: "caveats", stepRole: "qa", stepStartedAt: null }).where(eq(taskReviewCycles.id, world.qaCycle.id));
    await world.setup.database.insert(taskReviewRounds).values({ cycleId: world.qaCycle.id, number: 1, verdict: "caveats", reportPath: REPORT_PATH });
    const stored = await new DrizzleReviewCycleDao(world.setup.database).requestAction({ cycleId: world.qaCycle.id, revision: world.qaCycle.revision, action: "fix", by: world.setup.ownerId, at: world.clock.now() });
    expect(stored?.pendingAction).toBe("fix");
    await cycle(world);
    const [updated] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    const sessions = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.qaCycle.id));
    expect(updated).toMatchObject({ state: "executing", stepRole: "execute", round: 1, pendingAction: null });
    expect(sessions).toHaveLength(1);
    expect(sessions[0]).toMatchObject({ purpose: "qa_execute", id: updated!.executeSessionId });
    expect(await world.harness.context.readPrompt(sessions[0]!.id)).toBe(qaCaveatsPrompt({ folder: "docs/specs/login", reportPath: REPORT_PATH }));
  });

  it("retries a failed QA execution in a replacement session with the initial execution prompt", async () => {
    const world = await qaCycleWorkerWorld(() => [{ kind: "wait_message" }]);
    await world.setup.database.update(taskReviewCycles).set({ state: "caveats", stepRole: "qa" }).where(eq(taskReviewCycles.id, world.qaCycle.id));
    await world.setup.database.insert(taskReviewRounds).values({ cycleId: world.qaCycle.id, number: 1, verdict: "caveats", reportPath: REPORT_PATH });
    const dao = new DrizzleReviewCycleDao(world.setup.database);
    await dao.requestAction({ cycleId: world.qaCycle.id, revision: world.qaCycle.revision, action: "fix", by: world.setup.ownerId, at: world.clock.now() });
    await cycle(world);
    const [before] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    await world.setup.database.update(taskTerminalSessions).set({ status: "ended", endedAt: world.clock.now() }).where(eq(taskTerminalSessions.id, before!.executeSessionId!));
    await world.setup.database.update(taskReviewCycles).set({ state: "failed", failure: "Falha recuperável" }).where(eq(taskReviewCycles.id, world.qaCycle.id));
    await dao.requestAction({ cycleId: world.qaCycle.id, revision: before!.revision, action: "retry", by: world.setup.ownerId, at: world.clock.now() });
    await cycle(world);
    const [retried] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    const sessions = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.qaCycle.id));
    expect(retried).toMatchObject({ state: "executing", stepRole: "execute", round: 1, attempt: 2 });
    expect(sessions).toHaveLength(2);
    const replacement = sessions.find((session) => session.id === retried!.executeSessionId)!;
    expect(replacement).toMatchObject({ purpose: "qa_execute", requestKey: reviewOpenRequestKey({ cycleId: world.qaCycle.id, role: "execute", attempt: 2 }) });
    expect(replacement.id).not.toBe(before!.executeSessionId);
    expect(await world.harness.context.readPrompt(replacement.id)).toBe(`Corrija os bugs abertos do relatório de QA ${REPORT_PATH}, do maior impacto para o menor, com um teste de regressão por correção (falha antes, passa depois). Corrija cada bug em todas as telas e caminhos que o documento dele cita e confira pelos passos de reprodução dele que o resultado esperado aparece; não termine com um bug aberto sem dizer na sua resposta final por que ele não foi corrigido. Rode a suíte automatizada do projeto antes de terminar. Não altere docs/qa/. Não faça commit, push nem PR sem eu pedir. Ao terminar, grave a linha "etapa: qa" em docs/specs/login/qa/etapa.md.`);
  });

  it("retries execution in the live session and advances to the next QA round", async () => {
    const world = await qaCycleWorkerWorld(({ purpose }) => purpose === "qa_execute" ? [
      { kind: "write_file", path: QA_STAGE, content: "etapa: inválida\n" }, { kind: "end_turn" }, { kind: "wait_message" },
      { kind: "write_file", path: QA_STAGE, content: "etapa: qa\n" }, { kind: "end_turn" }, { kind: "wait_message" },
    ] : [
      { kind: "write_file", path: QA_STAGE, content: "etapa: plano\n" }, { kind: "end_turn" }, { kind: "wait_message" },
      { kind: "write_file", path: REPORT_PATH, content: "# QA\n" }, { kind: "write_file", path: QA_STAGE, content: `relatorio: ${REPORT_PATH}\netapa: execute\n` }, { kind: "end_turn" }, { kind: "wait_message" },
    ]);
    const failed = await reachState(world, "failed");
    expect(failed).toMatchObject({ stepRole: "execute", round: 1 });
    await new DrizzleReviewCycleDao(world.setup.database).requestAction({ cycleId: world.qaCycle.id, revision: failed.revision, action: "retry", by: world.setup.ownerId, at: world.clock.now() });
    await cycle(world);
    expect(world.runtime.runnerOf(failed.executeSessionId!).received).toContain(`Corrija os bugs abertos do relatório de QA ${REPORT_PATH}, do maior impacto para o menor, com um teste de regressão por correção (falha antes, passa depois). Corrija cada bug em todas as telas e caminhos que o documento dele cita e confira pelos passos de reprodução dele que o resultado esperado aparece; não termine com um bug aberto sem dizer na sua resposta final por que ele não foi corrigido. Rode a suíte automatizada do projeto antes de terminar. Não altere docs/qa/. Não faça commit, push nem PR sem eu pedir. Ao terminar, grave a linha "etapa: qa" em docs/specs/login/qa/etapa.md.`);
    const next = await reachState(world, "reviewing");
    expect(next).toMatchObject({ round: 2, executeSessionId: failed.executeSessionId });
  });

  it("retries the caveats correction with the caveats message", async () => {
    const world = await qaCycleWorkerWorld(({ purpose }) => purpose === "qa_execute" ? [
      { kind: "write_file", path: QA_STAGE, content: "etapa: inválida\n" }, { kind: "end_turn" }, { kind: "wait_message" },
    ] : [
      { kind: "write_file", path: QA_STAGE, content: "etapa: plano\n" }, { kind: "end_turn" }, { kind: "wait_message" },
      { kind: "write_file", path: REPORT_PATH, content: "# Ressalvas\n" }, { kind: "write_file", path: QA_STAGE, content: `relatorio: ${REPORT_PATH}\netapa: ressalvas\n` }, { kind: "end_turn" }, { kind: "wait_message" },
    ]);
    const caveats = await reachState(world, "caveats");
    await new DrizzleReviewCycleDao(world.setup.database).requestAction({ cycleId: world.qaCycle.id, revision: caveats.revision, action: "fix", by: world.setup.ownerId, at: world.clock.now() });
    const failed = await reachState(world, "failed");
    await new DrizzleReviewCycleDao(world.setup.database).requestAction({ cycleId: world.qaCycle.id, revision: failed.revision, action: "retry", by: world.setup.ownerId, at: world.clock.now() });
    await cycle(world);
    expect(world.runtime.runnerOf(failed.executeSessionId!).received).toContain(`Corrija o que depende de código nas ressalvas do relatório de QA ${REPORT_PATH} (os bugs abertos, conferidos pelos passos de reprodução de cada um), com um teste de regressão por correção, e rode a suíte automatizada do projeto. Não altere docs/qa/. Não faça commit, push nem PR sem eu pedir. Ao terminar, grave "etapa: qa" em docs/specs/login/qa/etapa.md.`);
  });
});

const REPORT_PATH = "docs/qa/reports/2026-11-23-login-rodada-1.md";
const QA_STAGE = "docs/specs/login/qa/etapa.md";

async function reachState(world: Awaited<ReturnType<typeof qaCycleWorkerWorld>>, state: string) {
  for (let index = 0; index < 12; index += 1) {
    world.clock.advance(1_000);
    await cycle(world);
    const [row] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    if (row?.state === state) return row;
  }
  throw new Error(`O ciclo não alcançou ${state}.`);
}

