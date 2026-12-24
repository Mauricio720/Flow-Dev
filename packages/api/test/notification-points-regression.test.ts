import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles } from "../src/infra/database/schema";
import { regressionCycleWorkerWorld } from "./regression-cycle-support";
import { recordedDeliveries } from "./support/notificationPoints";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";

const REPORT = "docs/specs/login/regressao/2026-11-23-rodada-1.md";
const STAGE = "docs/specs/login/regressao/etapa.md";
afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("regression notification points", () => {
  it("V-10a records EV-25 once when the suite is approved", async () => {
    const world = await regressionCycleWorkerWorld(() => [...approved(), { kind: "wait_message" }]);
    await until(world, "approved");
    expect((await recordedDeliveries(world.setup.database)).map((row) => [row.kind, row.refs])).toEqual([["EV-25", { cycleId: world.regressionCycle.id, round: 1 }]]);
    await cycle(world);
    expect((await recordedDeliveries(world.setup.database)).map((row) => row.kind)).toEqual(["EV-25"]);
  });
  it("V-10b records EV-26 once on the first feature break", async () => {
    const world = await regressionCycleWorkerWorld(() => [{ kind: "write_file", path: REPORT, content: "## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|\n| F-01 | login | feature | falha |\n## Correções sugeridas\n### F-01\nAjustar login." }, { kind: "write_file", path: STAGE, content: `etapa: quebras\nrelatorio: ${REPORT}\n` }, { kind: "end_turn" }, { kind: "wait_message" }]);
    await until(world, "caveats");
    const rows = await recordedDeliveries(world.setup.database);
    expect(rows.map((row) => [row.kind, row.refs])).toEqual([["EV-26", { cycleId: world.regressionCycle.id, round: 1 }]]);
  });
  it("V-10c records EV-27 for a blocked run, malformed report and failed session", async () => {
    const blocked = await regressionCycleWorkerWorld(() => [{ kind: "write_file", path: STAGE, content: "etapa: bloqueada\nmotivo: banco fora\n" }, { kind: "end_turn" }, { kind: "wait_message" }]);
    await until(blocked, "failed");
    const invalid = await regressionCycleWorkerWorld(() => [{ kind: "write_file", path: REPORT, content: "sem tabela" }, { kind: "write_file", path: STAGE, content: `etapa: aprovada\nrelatorio: ${REPORT}\n` }, { kind: "end_turn" }, { kind: "wait_message" }]);
    await until(invalid, "failed");
    const rows = await recordedDeliveries(invalid.setup.database);
    expect(rows.map((row) => row.kind)).toEqual(["EV-27"]);
    const launchFailed = await regressionCycleWorkerWorld(() => [{ kind: "fail", detail: "runtime indisponível" }]);
    await until(launchFailed, "failed");
    expect((await recordedDeliveries(launchFailed.setup.database)).map((row) => row.kind)).toEqual(["EV-27"]);
  });
});

async function until(world: Awaited<ReturnType<typeof regressionCycleWorkerWorld>>, state: string) {
  for (let index = 0; index < 12; index += 1) {
    await cycle(world);
    await cycle(world);
    const [current] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.regressionCycle.id));
    if (current?.state === state) return current;
    world.clock.advance(1_000);
  }
  throw new Error(`Regressão não chegou ao estado ${state}.`);
}

function approved(): ScriptStep[] { return [{ kind: "write_file", path: REPORT, content: "## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|" }, { kind: "write_file", path: STAGE, content: `etapa: aprovada\nrelatorio: ${REPORT}\n` }, { kind: "end_turn" }]; }
