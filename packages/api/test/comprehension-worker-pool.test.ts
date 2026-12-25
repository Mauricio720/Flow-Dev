import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ComprehensionWorkerPool } from "../src/controllers/comprehensionWorkerPool";
import { closeComprehensionWorld, type ComprehensionWorld } from "./comprehension-service-support";
import { comprehensionPool, queuedWork, started, taskPool } from "./comprehension-worker-pool-support";
import { agentHome, answer, cleanAgentHomes, readingOf, requestedWorld, script, staged, textWorker } from "./comprehension-worker-support";
import { compositionOf } from "./comprehension-knowledge-support";
import { closeTaskFixture } from "./task-api-support";

afterEach(async () => { vi.restoreAllMocks(); await closeComprehensionWorld(); await closeTaskFixture(); await cleanAgentHomes(); });

const SERVED = ["awaiting_clarification", "review"];

function refusedComposition() {
  const { plan, sections } = compositionOf("Rode os testes.");
  const modules = sections[0]!.modules.map((module) => ({ ...module, title: "Módulo recusado", questionId: "outra" }));
  return answer({ plan, sections: [{ ...sections[0]!, modules }] });
}

describe("ComprehensionWorkerPool", () => {
  it("V-09i serves Issue Author and Planning while a Skill Human text is running", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const home = await agentHome({});
    const pidFile = join(home, "pid.json");
    await script(home, { claude: { mode: "sleep", ms: 30_000, pidFile } });
    const work = await queuedWork();
    const stop = new AbortController();
    const running = comprehensionPool(work, home).run(stop.signal);
    await started(pidFile);
    const tasks = taskPool(work).runPool(stop.signal);
    await expect.poll(work.served, { timeout: 5000 }).toEqual(SERVED);
    expect(await work.textState()).toBe("running");
    stop.abort();
    await Promise.all([running, tasks]);
  });

  it("V-09j keeps the text loop and the task pool working when the illustration loop throws", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "info").mockImplementation(() => {});
    const home = await agentHome({ claude: staged() });
    const work = await queuedWork();
    let failures = 0;
    const broken = { tick: async () => { failures += 1; throw new Error("boom"); } };
    const text = textWorker({ database: work.setup.database } as ComprehensionWorld, home);
    const stop = new AbortController();
    const running = new ComprehensionWorkerPool(text, broken, { pollMs: 20 }).run(stop.signal);
    const tasks = taskPool(work).runPool(stop.signal);
    await expect.poll(work.served, { timeout: 5000 }).toEqual(SERVED);
    await expect.poll(work.textState, { timeout: 5000 }).toBe("ready");
    await expect.poll(() => failures > 2, { timeout: 5000 }).toBe(true);
    stop.abort();
    await Promise.all([running, tasks]);
    expect(logged.mock.calls[0]![0]).toContain("comprehension.loop_error");
  });

  it("V-09k e MC V-05v registram uma linha por pedido, sem texto da fonte, do pedido ou da recusa", async () => {
    const lines: string[] = [];
    vi.spyOn(console, "info").mockImplementation((line: string) => void lines.push(line));
    vi.spyOn(console, "error").mockImplementation((line: string) => void lines.push(line));
    const { world, home, request } = await requestedWorld();
    await textWorker(world, home, { log: undefined }).tick();
    const failed = await world.service.generate(world.ana, world.input);
    await script(home, { claude: { reading: [readingOf()], composing: [refusedComposition()] } });
    await textWorker(world, home, { log: undefined }).tick();
    const retried = await world.service.generate(world.ana, world.input);
    await script(home, { claude: staged() });
    await textWorker(world, home, { log: undefined }).tick();
    const events = lines.filter((line) => line.includes("comprehension.request")).map((line) => JSON.parse(line) as Record<string, unknown>);
    const timed = { reading: expect.any(Number), composing: expect.any(Number) };
    const ready = { kind: "text", agent: "claude", model: "sonnet", result: "ready", reason: null, units: 1, discarded: 0, uncovered: expect.any(Number), durationMs: expect.any(Number), stage: "composing", compositions: 1, modules: { text: 1 }, discardedModules: {}, keptImages: 0 };
    expect(events).toEqual([
      expect.objectContaining({ ...ready, requestId: request.id, profile: "skill", stageMs: timed, reusedReading: false }),
      expect.objectContaining({ requestId: failed.id, result: "failed", reason: "composition_invalid", units: 1, stage: "composing", stageMs: timed, reusedReading: false, compositions: 2, modules: {}, discardedModules: { no_question: 1 }, keptImages: 0 }),
      expect.objectContaining({ ...ready, requestId: retried.id, stageMs: { composing: expect.any(Number) }, reusedReading: true }),
    ]);
    expect(lines.join("\n")).not.toMatch(/Sempre rode os testes|Rode os testes|Módulo recusado|Pergunta q1|Uma regra simples|não passou na conferência/u);
  });
});
