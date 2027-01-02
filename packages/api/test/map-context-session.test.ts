import { afterEach, describe, expect, it, vi } from "vitest";
import { readFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { taskMapContextDeliveries, taskMapContexts, taskTerminalSessions } from "../src/infra/database/schema";
import { readySetup } from "./terminal-open-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders, openInput, readSessionPrompt, sessionFolder } from "./terminal-support";
import { attachmentWorld } from "./terminal-attachment-support";
import { approvedWork, gitClone, linkClone } from "./terminal-support";
import { terminalHarness } from "./terminal-harness";
import { createMapContextService } from "../src/application/services/map-context/mapContextService";
import { DrizzleMapContextDao } from "../src/infra/database/dao/map-context/drizzleMapContextDao";
import { SessionMapContext } from "../src/application/services/map-context/sessionMapContext";
import { linkMapTarget } from "./map-context-link-support";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("map context session delivery", () => {
  it("V-02a and V-02g writes the versioned context after attachments and records metadata without text", async () => {
    const { setup, harness } = await readySetup();
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    await linkMapTarget(setup);
    const result = await harness.caller.terminal.open(openInput(setup, { prompt: "Do the linked work." }));
    const folder = join(sessionFolder(harness.state, result.sessionId), "contexto", "anexos");
    const contextPath = join(folder, "mapa-contexto.md");
    expect(await stat(contextPath).then((info) => info.isFile())).toBe(true);
    expect(await readFile(contextPath, "utf8")).toContain("Issue #41");
    const prompt = await readSessionPrompt(harness.state, result.sessionId);
    expect(prompt).toContain("Do the linked work.\n\nContexto do mapa\nLeia o retrato do mapa antes de começar:");
    expect(prompt).toContain(contextPath);
    const [context] = await setup.database.select().from(taskMapContexts);
    const [delivery] = await setup.database.select().from(taskMapContextDeliveries);
    expect(delivery).toMatchObject({ contextId: context!.id, sessionId: result.sessionId, operationId: null, missingGuides: [] });
    expect(context).toMatchObject({ taskId: setup.taskId, number: 1, content: expect.stringContaining("API") });
    expect(JSON.stringify(delivery)).not.toContain("Alterar API");
    expect(info.mock.calls.flat().join(" ")).toMatch(new RegExp(`\\[map-context\\] delivered task=${setup.taskId} purpose=route version=1 bytes=\\d+ targets=1 missing_guides=0`));
  });

  it("V-02d leaves the prompt and database unchanged when there is no map link", async () => {
    const { setup, harness } = await readySetup();
    const prompt = "Pedido byte a byte sem alteração.";
    const result = await harness.caller.terminal.open(openInput(setup, { prompt }));
    expect(await readSessionPrompt(harness.state, result.sessionId)).toBe(prompt);
    expect(await setup.database.select().from(taskMapContexts)).toEqual([]);
    expect(await setup.database.select().from(taskMapContextDeliveries)).toEqual([]);
  });

  it("V-02c preserves a 20,000-character request and appends the map path after it", async () => {
    const { setup, harness } = await readySetup();
    await linkMapTarget(setup);
    const request = "x".repeat(20_000);
    const result = await harness.caller.terminal.open(openInput(setup, { prompt: request }));
    const prompt = await readSessionPrompt(harness.state, result.sessionId);
    expect(prompt.slice(0, request.length)).toBe(request);
    expect(prompt.slice(request.length)).toContain("Contexto do mapa");
  });

  it("V-02e fails the launch without a delivery when writing the context file fails", async () => {
    const setup = await approvedWork();
    await linkMapTarget(setup);
    const clone = await gitClone();
    await linkClone(setup, clone);
    const mapContext = new SessionMapContext(createMapContextService(new DrizzleMapContextDao(setup.database)), { writeSessionFile: async () => { throw new Error("falha ao gravar mapa"); } }, { delivered: () => undefined });
    const harness = await terminalHarness(setup, { mapContext });
    const input = openInput(setup);
    await expect(harness.caller.terminal.open(input)).rejects.toThrow();
    expect(await setup.database.select().from(taskMapContextDeliveries)).toEqual([]);
    const [session] = await setup.database.select().from((await import("../src/infra/database/schema")).taskTerminalSessions);
    expect(session).toMatchObject({ status: "launch_failed", launchError: "falha ao gravar mapa" });
    await expect(stat(sessionFolder(harness.state, session!.id))).rejects.toThrow();
  });

  it("V-02f includes the context alongside the attachment count boundary", async () => {
    const world = await attachmentWorld(2);
    await linkMapTarget(world.setup);
    const attachmentIds: string[] = [];
    for (let index = 0; index < 8; index += 1) attachmentIds.push((await world.upload(`nota-${index}.md`, new Uint8Array(Buffer.from(`# Nota ${index}`)))).id);
    const result = await world.open({ attachmentIds, issueImageIds: ["00000000-0000-4000-8000-000000000101", "00000000-0000-4000-8000-000000000102"] });
    const folder = join(sessionFolder(world.harness.state, result.sessionId), "contexto", "anexos");
    expect(await readdir(folder)).toHaveLength(11);
    expect(await readFile(join(folder, "mapa-contexto.md"), "utf8")).toContain("API");
  });
});
