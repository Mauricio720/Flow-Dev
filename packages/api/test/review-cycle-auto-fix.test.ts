import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { caveatsPrompt } from "../src/application/services/review/reviewPrompts";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { reviewCycleWorkerWorld } from "./review-cycle-world";
import { tickUntil } from "./review-cycle-sessions-support";
import { FOLDER } from "./plan-support";

const STAGE_PATH = `${FOLDER}/reviews/etapa.md`;
const REPORT_004 = `${FOLDER}/reviews/review-004.md`;
const REPORT_005 = `${FOLDER}/reviews/review-005.md`;
const CAVEATS_WITH_BATCHES = "---\nverdict: APROVADO COM RESSALVAS\nlotes: 1\n---\n\n# Revisão com menores\n";

function reviewStep(reportPath: string, stage: string, content = CAVEATS_WITH_BATCHES): ScriptStep[] {
  return [
    { kind: "write_file", path: reportPath, content },
    { kind: "write_file", path: STAGE_PATH, content: `etapa: ${stage}\nrelatorio: ${reportPath}\n` },
    { kind: "end_turn" },
    { kind: "wait_message" },
  ];
}

const EXECUTION_ONCE: ScriptStep[] = [{ kind: "write_file", path: STAGE_PATH, content: "etapa: review\n" }, { kind: "end_turn" }, { kind: "wait_message" }];

afterEach(async () => {
  await closeTaskFixture();
  await cleanupTerminalFolders();
});

describe("ReviewCycleStep automatic caveats fix", () => {
  it("sends the first caveats with batches to the executor without an operator action", async () => {
    const world = await reviewCycleWorkerWorld([...reviewStep(REPORT_004, "ressalvas"), ...reviewStep(REPORT_005, "aprovada", "# Aprovado\n")], EXECUTION_ONCE);
    const fixing = await tickUntil(world, (current) => current.state === "executing");
    expect(fixing).toMatchObject({ stepRole: "execute", round: 1, pendingAction: null });
    const [executor] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, fixing.executeSessionId!));
    expect(await world.harness.context.readPrompt(executor!.id)).toBe(caveatsPrompt({ folder: FOLDER, reportPath: REPORT_004 }));
    const approved = await tickUntil(world, (current) => current.state === "approved");
    expect(approved.round).toBe(2);
  });

  it("waits for the operator when caveats come back after the automatic fix", async () => {
    const world = await reviewCycleWorkerWorld([...reviewStep(REPORT_004, "ressalvas"), ...reviewStep(REPORT_005, "ressalvas")], EXECUTION_ONCE);
    const waiting = await tickUntil(world, (current) => current.state === "caveats" && current.round === 2);
    expect(waiting).toMatchObject({ pendingAction: null, stepStartedAt: null });
  });

  it("waits for the operator when the caveats report has no batch to fix", async () => {
    const world = await reviewCycleWorkerWorld(reviewStep(REPORT_004, "ressalvas", "---\nlotes: 0\n---\n"));
    const waiting = await tickUntil(world, (current) => current.state === "caveats");
    expect(waiting).toMatchObject({ round: 1, pendingAction: null });
  });
});
