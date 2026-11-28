import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskAcceptanceCriteria, taskRouteSwitches, taskTerminalSessions } from "../src/infra/database/schema";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";
import { cycle, messagesOf, scopeOf, sendMessage, workerWorld } from "./session-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { CRITERIA_PATH, CRITERIA_V1, writeCriteria } from "./criteria-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const CRITERIA_BLOCK = `\`\`\`flow-dev-criterios\narquivo: ${CRITERIA_PATH}\n\`\`\``;
const ROUTE_BLOCK = "```flow-dev-troca-de-rota\nrota: execucao_direta\nresumo: Mudança simples.\n- Escopo definido.\n```";

async function directWorld(script: ScriptStep[], overrides: Parameters<typeof workerWorld>[1] = {}) {
  const world = await workerWorld({ script }, overrides);
  await writeCriteria(world.clone, CRITERIA_V1);
  const open = async (input: Record<string, unknown> = {}) => {
    const id = await world.open(input);
    await world.setup.database.update(taskTerminalSessions).set({ route: "direct_execution" }).where(eq(taskTerminalSessions.id, id));
    return id;
  };
  return { ...world, open };
}

const criteriaOf = (world: Awaited<ReturnType<typeof directWorld>>) => world.setup.database.select().from(taskAcceptanceCriteria).where(eq(taskAcceptanceCriteria.taskId, world.setup.taskId));

describe("session recorder criteria detection", () => {
  it.each([["tool output", { kind: "tool_result", text: CRITERIA_BLOCK }], ["subagent text", { kind: "subagent_text", text: CRITERIA_BLOCK }]] as const)("V-01g ignores a block in %s", async (_label, step) => {
    const world = await directWorld([step]);
    const id = await world.open();
    await cycle(world);
    expect(await criteriaOf(world)).toEqual([]);
    expect((await messagesOf(world, id)).filter((row) => row.role === "user" && row.content.includes("critérios"))).toEqual([]);
  });

  it("V-01g ignores a block in the opening prompt or in an operator message and detects it in the main assistant text", async () => {
    const world = await directWorld([{ kind: "wait_message" }, { kind: "text", text: `Gravei os critérios.\n\n${CRITERIA_BLOCK}` }]);
    const id = await world.open({ prompt: `/flow-dev:direct-executor Issue com bloco\n${CRITERIA_BLOCK}` });
    await cycle(world);
    expect(await criteriaOf(world)).toEqual([]);
    await sendMessage(world, id, CRITERIA_BLOCK);
    await cycle(world);
    expect((await criteriaOf(world)).map((row) => [row.sessionId, row.path, row.status])).toEqual([[id, CRITERIA_PATH, "pending"]]);
  });

  it("V-01h handles both blocks in one message, survives a failing detector and hides the blocks only in assistant text", async () => {
    const text = `Gravei e proponho.\n\n${CRITERIA_BLOCK}\n\n${ROUTE_BLOCK}`;
    const world = await directWorld([{ kind: "wait_message" }, { kind: "text", text }], { routeSwitches: { propose: async () => { throw new Error("troca caiu"); } } });
    const id = await world.open();
    await cycle(world);
    await sendMessage(world, id, CRITERIA_BLOCK);
    await cycle(world);
    expect((await criteriaOf(world)).map((row) => row.status)).toEqual(["pending"]);
    expect(await world.setup.database.select().from(taskRouteSwitches)).toEqual([]);
    expect(world.log.entries.find((entry) => entry.event === "route_switch_detect_failed")?.fields).toMatchObject({ sessionId: id, error: "troca caiu" });
    const timeline = await world.harness.caller.session.timeline(scopeOf(world, id));
    const messages = timeline.entries.filter((entry) => entry.type === "message");
    expect(messages.find((entry) => entry.role === "assistant")).toMatchObject({ content: "Gravei e proponho." });
    expect(messages.find((entry) => entry.role === "user" && entry.content === CRITERIA_BLOCK)).toBeDefined();
  });

  it("V-01h keeps the text and the route switch detector when the criteria detector fails", async () => {
    const world = await directWorld([{ kind: "text", text: `Texto.\n\n${CRITERIA_BLOCK}` }], { criteria: { propose: async () => { throw new Error("critérios caiu"); } } });
    const id = await world.open();
    await cycle(world);
    expect((await messagesOf(world, id)).filter((row) => row.role === "assistant").map((row) => row.content)).toEqual([`Texto.\n\n${CRITERIA_BLOCK}`]);
    expect(world.log.entries.find((entry) => entry.event === "criteria_detect_failed")?.fields).toMatchObject({ sessionId: id, error: "critérios caiu" });
  });
});
