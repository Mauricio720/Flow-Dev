import { afterEach, describe, expect, it } from "vitest";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { regressionCodeSituation } from "../src/application/services/review/regressionCycleView";
import { regressionCycleWorkerWorld } from "./regression-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("regression cycle code during a round", () => {
  it("V-07h shows a round as changed when the code moves while it runs", async () => {
    const world = await regressionCycleWorkerWorld(greenRound());
    await cycle(world);
    await cycle(world);
    const [session] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.regressionCycle.id));
    await mkdir(join(session!.checkoutPath, "src"), { recursive: true });
    await writeFile(join(session!.checkoutPath, "src/during-round.ts"), "export const late = true;\n");
    const cycles = new DrizzleReviewCycleDao(world.setup.database);
    for (let tick = 0; tick < 8 && (await cycles.findLatestByKind(world.setup.taskId, "regression"))!.state !== "approved"; tick += 1) {
      world.clock.advance(1_000);
      await cycle(world);
    }
    const approved = (await cycles.findLatestByKind(world.setup.taskId, "regression"))!;
    expect(approved.state).toBe("approved");
    expect(await regressionCodeSituation(createWorkCodeService(world.setup.database), approved)).toBe("changed");
  });
});

function greenRound() {
  const report = "docs/specs/login/regressao/2026-11-23-rodada-1.md";
  return [
    { kind: "write_file" as const, path: report, content: "## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|" },
    { kind: "write_file" as const, path: "docs/specs/login/regressao/etapa.md", content: `etapa: aprovada\nrelatorio: ${report}\n` },
    { kind: "end_turn" as const },
    { kind: "wait_message" as const },
  ];
}
