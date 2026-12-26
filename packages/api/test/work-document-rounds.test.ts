import { asc, eq } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WorkDocumentRequester } from "../src/application/services/work-documents/workDocumentRequester";
import { taskReviewCycles, taskReviewRounds } from "../src/infra/database/schema";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";
import { workDocumentRef } from "../src/schemas/workDocument";
import { qaCycleWorkerWorld } from "./qa-cycle-support";
import { EXECUTION, REVIEW_TWICE } from "./review-cycle-rounds-support";
import { tickUntil } from "./review-cycle-sessions-support";
import { reviewCycleWorkerWorld } from "./review-cycle-world";
import { cycle } from "./session-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { sourceTextsOf } from "./work-document-support";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

type Database = Parameters<typeof sourceTextsOf>[0]["database"];

const MAX_TICKS = 12;
const STAGE = "docs/specs/login/qa/etapa.md";
const REPORT_ONE = "docs/qa/reports/rodada-1.md";
const REPORT_TWO = "docs/qa/reports/rodada-2.md";
const pause: ScriptStep[] = [{ kind: "end_turn" }, { kind: "wait_message" }];
const report = (path: string, content: string, stage: string): ScriptStep[] => [{ kind: "write_file", path, content }, { kind: "write_file", path: STAGE, content: `relatorio: ${path}\netapa: ${stage}\n` }, ...pause];
const QA_ROUNDS: ScriptStep[] = [{ kind: "write_file", path: STAGE, content: "etapa: plano\n" }, ...pause, ...report(REPORT_ONE, "# QA reprovado\n", "execute"), ...report(REPORT_TWO, "# QA aprovado\n", "aprovada")];
const QA_EXECUTION: ScriptStep[] = [{ kind: "write_file", path: STAGE, content: "etapa: qa\n" }, ...pause];

const roundsOf = (database: Database, cycleId: string) => database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, cycleId)).orderBy(asc(taskReviewRounds.number));

async function reportsOf(database: Database) {
  return (await sourceTextsOf({ database })).filter(({ ref }) => ref.startsWith("report:"));
}

async function approvedQa() {
  const world = await qaCycleWorkerWorld(({ purpose }) => purpose === "qa_execute" ? QA_EXECUTION : QA_ROUNDS);
  for (let tick = 0; tick < MAX_TICKS; tick += 1) {
    await cycle(world);
    const [row] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    if (row!.state === "approved") return world;
    world.clock.advance(1_000);
  }
  throw new Error("O QA não foi aprovado.");
}

async function approvedReview() {
  const world = await reviewCycleWorkerWorld(REVIEW_TWICE, EXECUTION);
  await tickUntil(world, (current) => current.state === "approved");
  return world;
}

describe("automatic request of round reports", () => {
  it("CA-06 asks for the rejected and the approved review reports", async () => {
    const world = await approvedReview();
    const { database, taskId } = world.setup;
    const rounds = await roundsOf(database, world.reviewCycle.id);
    expect(rounds.map(({ verdict }) => verdict)).toEqual(["rejected", "approved"]);
    const refs = rounds.map(({ reportVersionId }) => workDocumentRef({ kind: "report", taskId, id: reportVersionId! }));
    expect(await reportsOf(database)).toEqual([{ state: "queued", ref: refs[0], text: "Relatório interno de revisão" }, { state: "queued", ref: refs[1], text: "Relatório aprovado" }]);
  });

  it("CA-06 asks for the rejected and the approved QA reports", async () => {
    const world = await approvedQa();
    const { database } = world.setup;
    expect((await roundsOf(database, world.qaCycle.id)).map(({ verdict }) => verdict)).toEqual(["rejected", "approved"]);
    expect((await reportsOf(database)).map(({ state, text }) => [state, text])).toEqual([["queued", "# QA reprovado\n"], ["queued", "# QA aprovado\n"]]);
  });

  it("CA-08 records the rounds and finishes the cycles when the request fails", async () => {
    vi.spyOn(process.stderr, "write").mockReturnValue(true);
    vi.spyOn(WorkDocumentRequester.prototype as never, "enqueue").mockRejectedValue(new Error("fila fora") as never);
    const review = await approvedReview();
    expect((await roundsOf(review.setup.database, review.reviewCycle.id)).map(({ verdict }) => verdict)).toEqual(["rejected", "approved"]);
    expect(await reportsOf(review.setup.database)).toEqual([]);
    await closeTaskFixture();
    const qa = await approvedQa();
    expect((await roundsOf(qa.setup.database, qa.qaCycle.id)).map(({ verdict }) => verdict)).toEqual(["rejected", "approved"]);
  });
});
