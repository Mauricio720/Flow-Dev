import { afterEach, describe, expect, it } from "vitest";
import { directStepWorld } from "./automation-direct-step-support";
import { automationRow, userMessagesOf } from "./automation-engine-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

const CONTINUATION = expect.stringContaining("a sessão foi interrompida");

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("automation pauses and resumes a halted direct execution", () => {
  it.each([
    ["usage limit", { status: "interrupted" }, "Limite de uso da conta Principal atingido. Libera às 20:30.", "usage_limit", "Libera às 20:30"],
    ["operator interrupt", { status: "interrupted" }, "Interrompido por você", "stage_stopped", "Você parou a Execução"],
    ["session ended by the operator", { status: "ended", endReason: "other" }, null, "stage_stopped", "Você parou a Execução"],
    ["session that could not come back", { status: "ended", endReason: "resume_failed" }, null, "stage_failed", "A sessão da Execução terminou antes"],
  ])("pauses a direct execution on %s and stays paused", async (_name, session, note, pauseCode, reason) => {
    const world = await directStepWorld(session);
    if (note) await world.note(note);
    await world.step.run();
    const paused = await automationRow(world);
    expect(paused).toMatchObject({ state: "paused", pauseCode, pauseReason: expect.stringContaining(reason) });
    await world.step.run();
    expect((await automationRow(world)).revision).toBe(paused.revision);
    expect(await userMessagesOf(world, world.session.id)).toEqual([]);
  });

  it("continues the direct session when the operator resumes after interrupting it", async () => {
    const world = await directStepWorld({ status: "interrupted" });
    await world.note("Interrompido por você");
    await world.step.run();
    await world.resume();
    await world.step.run();
    expect(await automationRow(world)).toMatchObject({ state: "running", stageRetries: 1 });
    expect(await userMessagesOf(world, world.session.id)).toEqual([CONTINUATION]);
  });
});
