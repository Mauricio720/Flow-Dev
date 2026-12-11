import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { reviewOpenRequestKey } from "../src/application/services/review/reviewRequestKeys";
import { qaCycleWorld, qaCycleWorkerWorld } from "./qa-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("tasks.qa actions", () => {
  it("V-06c authorizes operators and rejects stale or invalid actions", async () => {
    const world = await qaCycleWorld();
    const qa = await seedCaveatsCycle(world);
    await world.setup.authorize(world.setup.readerId);
    const member = world.callerFor(world.setup.readerId).qa;
    const scope = { projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId: qa.id, revision: qa.revision };
    await expect(member.request({ ...scope, action: "accept" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    const owner = world.callerFor(world.setup.ownerId).qa;
    await expect(owner.request({ ...scope, action: "fix" })).resolves.toEqual({ ok: true });
    await expect(owner.request({ ...scope, action: "accept" })).rejects.toMatchObject({ code: "CONFLICT", cause: { reason: "qa_cycle_changed" } });
    const stored = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, qa.id));
    expect(stored[0]).toMatchObject({ pendingAction: "fix", pendingBy: world.setup.ownerId, revision: 2 });
  });

  it("V-06a stops a running QA and closes its session", async () => {
    const world = await qaCycleWorkerWorld(() => [{ kind: "wait_message" }]);
    await cycle(world);
    await cycle(world);
    const [before] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    const requested = await new DrizzleReviewCycleDao(world.setup.database).requestAction({ cycleId: world.qaCycle.id, revision: before!.revision, action: "stop", by: world.setup.ownerId, at: world.clock.now() });
    expect(requested?.pendingAction).toBe("stop");
    await cycle(world);
    await cycle(world);
    const [stopped] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    const sessions = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.qaCycle.id));
    expect(stopped).toMatchObject({ state: "stopped", endedBy: world.setup.ownerId, pendingAction: null });
    expect(sessions).toHaveLength(1);
    expect(sessions[0]?.status).toBe("ended");
  });

  it("V-06a accepts caveats and finishes the cycle", async () => {
    const world = await qaCycleWorkerWorld(() => [{ kind: "wait_message" }]);
    await world.setup.database.update(taskReviewCycles).set({ state: "caveats", stepRole: "qa", stepStartedAt: null }).where(eq(taskReviewCycles.id, world.qaCycle.id));
    await world.setup.database.insert(taskReviewRounds).values({ cycleId: world.qaCycle.id, number: 1, verdict: "caveats", reportPath: REPORT_PATH });
    const request = await new DrizzleReviewCycleDao(world.setup.database).requestAction({ cycleId: world.qaCycle.id, revision: world.qaCycle.revision, action: "accept", by: world.setup.ownerId, at: world.clock.now() });
    expect(request?.pendingAction).toBe("accept");
    await cycle(world);
    const [accepted] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    expect(accepted).toMatchObject({ state: "accepted", endedBy: world.setup.ownerId, pendingAction: null, round: 1 });
  });

  it.each([false, true])("V-06b retries a blocked first test with replacement=%s", async (replace) => {
    let launches = 0;
    const world = await qaCycleWorkerWorld(() => ++launches === 1 ? blockedScript() : [{ kind: "wait_message" }]);
    const failed = await reach(world, "failed");
    expect(failed).toMatchObject({ stepRole: "qa", round: 1, failure: "O QA não conseguiu testar: app indisponível" });
    expect(await world.setup.database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, world.qaCycle.id))).toHaveLength(0);
    if (replace) await world.setup.database.update(taskTerminalSessions).set({ status: "ended", endedAt: world.clock.now() }).where(eq(taskTerminalSessions.id, failed.reviewSessionId!));
    await new DrizzleReviewCycleDao(world.setup.database).requestAction({ cycleId: world.qaCycle.id, revision: failed.revision, action: "retry", by: world.setup.ownerId, at: world.clock.now() });
    await cycle(world);
    const [retried] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    expect(retried).toMatchObject({ state: "reviewing", stepRole: "qa", round: 1, attempt: replace ? 2 : 1, pendingAction: null });
    const prompt = `/flow-dev:qa-execution docs/qa Execute o ciclo de QA que você acabou de planejar. Suba o app conforme docs/qa/README.md e derrube-o ao terminar. Não corrija nada: pule o Passo 7 e registre cada achado no registro de bugs, porque outra sessão corrige. Faça o relatório começar, logo depois do título, com "## Resumo" e 2 a 5 frases em português simples sobre o que foi testado, o que funcionou e o que falhou; em seguida, inclua "## O que depende de você" com as verificações e decisões exclusivas da pessoa operadora, ou "Nada.". Salve o relatório em ${REPORT_PATH} e insira cada captura citada com a sintaxe de imagem do Markdown, com o caminho relativo ao relatório. Preserve os rótulos do modelo em cada documento de bug e insira cada captura na seção de evidências com sintaxe de imagem do Markdown e caminho relativo ao documento do bug. Verificações que só uma pessoa pode fazer, como contas reais de serviços externos, e decisões de produto vão em "O que depende de você" e não são bugs. Uma falha da suíte automatizada que também acontece na branch base é preexistente: cite-a no relatório e não a conte como bug. Em cada documento de bug, deixe os passos de reprodução e o resultado esperado que provam a correção. Ao terminar, grave em ${QA_STAGE} a linha "relatorio: " com o caminho do relatório e a etapa pelos bugs abertos desta rodada: "etapa: execute" se algum for Blocks-Completion, Data-Loss ou Trust-Damage, "etapa: ressalvas" se forem só Friction ou Cosmetic e "etapa: aprovada" se não houver bug aberto, mesmo com itens em "O que depende de você". Se não conseguir subir o app ou usar o browser, não continue: grave em ${QA_STAGE} a linha "etapa: bloqueada" e a linha "motivo: " com o que faltou, em uma frase.`;
    if (replace) {
      const [session] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, retried!.reviewSessionId!));
      expect(session).toMatchObject({ purpose: "qa", requestKey: reviewOpenRequestKey({ cycleId: world.qaCycle.id, role: "qa", attempt: 2 }) });
      expect(session!.id).not.toBe(failed.reviewSessionId);
      expect(await world.harness.context.readPrompt(session!.id)).toBe(prompt);
    } else {
      expect(retried!.reviewSessionId).toBe(failed.reviewSessionId);
      expect(world.runtime.runnerOf(failed.reviewSessionId!).received.at(-1)).toBe(prompt);
      expect(await reach(world, "approved")).toMatchObject({ round: 1, pendingAction: null });
      const [round] = await world.setup.database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, world.qaCycle.id));
      expect(round).toMatchObject({ number: 1, verdict: "approved", reportPath: REPORT_PATH, reportVersionId: expect.any(String) });
    }
  });
});
const REPORT_PATH = "docs/qa/reports/2026-11-23-login-rodada-1.md";
const QA_STAGE = "docs/specs/login/qa/etapa.md";

function blockedScript(): import("../src/infra/terminal/scriptedSessionSteps").ScriptStep[] {
  return [{ kind: "write_file", path: QA_STAGE, content: "etapa: plano\n" }, { kind: "end_turn" }, { kind: "wait_message" }, { kind: "write_file", path: QA_STAGE, content: "etapa: bloqueada\nmotivo: app indisponível\n" }, { kind: "end_turn" }, { kind: "wait_message" }, { kind: "write_file", path: REPORT_PATH, content: "# Aprovado\n" }, { kind: "write_file", path: QA_STAGE, content: `relatorio: ${REPORT_PATH}\netapa: aprovada\n` }, { kind: "end_turn" }, { kind: "wait_message" }];
}
async function reach(world: Awaited<ReturnType<typeof qaCycleWorkerWorld>>, state: string) {
  for (let tick = 0; tick < 12; tick += 1) {
    world.clock.advance(1_000); await cycle(world);
    const [row] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    if (row?.state === state) return row;
  }
  throw new Error(`O ciclo não alcançou ${state}.`);
}

async function seedCaveatsCycle(world: Awaited<ReturnType<typeof qaCycleWorld>>) {
  const cycle = await new DrizzleReviewCycleDao(world.setup.database).create({ taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: world.hostId, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" }, executor: { agent: "claude", model: "sonnet", effort: "high" }, tasksFolder: "docs/specs/login", partial: false, basis: "tasks", criteriaId: null, kind: "qa", stepRole: "qa" });
  await world.setup.database.update(taskReviewCycles).set({ state: "caveats" }).where(eq(taskReviewCycles.id, cycle.id));
  return cycle;
}
