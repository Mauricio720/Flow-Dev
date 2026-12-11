import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles } from "../src/infra/database/schema";
import { qaCycleWorkerWorld } from "./qa-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";
import { recordedDeliveries } from "./support/notificationPoints";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const QA_STAGE = "docs/specs/login/qa/etapa.md";
const MAX_TICKS = 16;

describe("QA notification points", () => {
  it("V-03a records only EV-17 with the report when QA approves", async () => {
    const reportPath = "docs/qa/reports/aprovado.md";
    const world = await qaCycleWorkerWorld(() => qaWithPlan([{ kind: "write_file", path: reportPath, content: "QA aprovado" }, { kind: "write_file", path: QA_STAGE, content: `relatorio: ${reportPath}\netapa: aprovada\n` }, { kind: "end_turn" }]));
    await until(world, "approved");
    const rows = await recordedDeliveries(world.setup.database);
    expect(rows.map((row) => row.kind)).toEqual(["EV-17"]);
    expect(rows[0]).toMatchObject({ refs: { cycleId: world.qaCycle.id, round: 1 }, content: { detail: { kind: "text", text: "QA aprovado" } } });
  });

  it("V-03b skips EV-18 on the first caveats, which the worker fixes alone, and records it when caveats come back", async () => {
    const first = "docs/qa/reports/ressalvas-1.md";
    const second = "docs/qa/reports/ressalvas-2.md";
    const world = await qaCycleWorkerWorld(({ purpose }) => purpose === "qa_execute" ? [{ kind: "write_file", path: QA_STAGE, content: "etapa: qa\n" }, { kind: "end_turn" }, { kind: "wait_message" }] : qaWithPlan([
      { kind: "write_file", path: first, content: "QA com ressalvas" }, { kind: "write_file", path: QA_STAGE, content: `relatorio: ${first}\netapa: ressalvas\n` }, { kind: "end_turn" }, { kind: "wait_message" },
      { kind: "write_file", path: second, content: "QA com ressalvas de novo" }, { kind: "write_file", path: QA_STAGE, content: `relatorio: ${second}\netapa: ressalvas\n` }, { kind: "end_turn" },
    ]));
    await until(world, "caveats", 2);
    const rows = await recordedDeliveries(world.setup.database);
    expect(rows.map((row) => [row.kind, row.refs])).toEqual([["EV-18", { cycleId: world.qaCycle.id, round: 2 }]]);
    expect(rows[0]!.content.detail).toEqual({ kind: "text", text: "QA com ressalvas de novo" });
  });

  it("V-03c records only EV-19 with the blocker reason when QA fails", async () => {
    const world = await qaCycleWorkerWorld(() => qaWithPlan([{ kind: "write_file", path: QA_STAGE, content: "etapa: bloqueada\nmotivo: app indisponível\n" }, { kind: "end_turn" }]));
    await until(world, "failed");
    const rows = await recordedDeliveries(world.setup.database);
    expect(rows.map((row) => row.kind)).toEqual(["EV-19"]);
    expect(rows[0]!.content.detail).toEqual({ kind: "text", text: "O QA não conseguiu testar: app indisponível" });
  });
});

function qaWithPlan(following: ScriptStep[]): ScriptStep[] {
  return [{ kind: "write_file", path: QA_STAGE, content: "etapa: plano\n" }, { kind: "end_turn" }, { kind: "wait_message" }, ...following];
}

async function until(world: Awaited<ReturnType<typeof qaCycleWorkerWorld>>, state: string, round?: number) {
  for (let attempt = 0; attempt < MAX_TICKS; attempt += 1) {
    world.clock.advance(1_000);
    await cycle(world);
    const [current] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    if (current?.state === state && (round === undefined || current.round === round)) return current;
  }
  throw new Error(`O QA não chegou ao estado ${state}.`);
}
