import { afterEach, describe, expect, it } from "vitest";
import { MapReconciliationService } from "../src/application/services/map-reconciliation/mapReconciliationService";
import { MapReconciliationController } from "../src/controllers/mapReconciliationController";
import { closeMapCycle, mapCycleWorld, type Answer } from "./map-cycle-support";
import { twoOpenVersions } from "./map-reconciliation-version-support";

afterEach(closeMapCycle);

const FIRST: Record<string, Answer> = { API: "Go", Banco: "Postgres", Worker: "Node" };
const REFUSED = { code: "map_decision_conflict" };

describe("map reconciliation actions bound to the current code version", () => {
  it("writes a decision only in the reconciliation of the current code", async () => {
    for (const [current, other] of [["tree-a", "tree-b"], ["tree-b", "tree-a"]] as const) {
      const world = await twoOpenVersions(current);
      const untouched = await world.stored(other);
      await expect(world.decide("rejected")).resolves.toMatchObject({ decision: "rejected", version: 2 });
      expect(await world.stored(other)).toEqual(untouched);
      expect((await world.stored(current))!.proposals.filter((proposal) => proposal.decision)).toHaveLength(1);
      await closeMapCycle();
    }
  });

  it("refuses every action when the current code has no reconciliation", async () => {
    const world = await twoOpenVersions("tree-c");
    const before = [await world.stored("tree-a"), await world.stored("tree-b")];
    expect(await world.api.get(world.actor, world.scope)).toMatchObject({ reconciliation: null, run: null, proposals: [] });
    await expect(world.decide("rejected")).rejects.toMatchObject(REFUSED);
    await expect(world.api.adjust(world.actor, { ...world.target, request: "Confira", requestKey: crypto.randomUUID() })).rejects.toMatchObject(REFUSED);
    await expect(world.api.retry(world.actor, { ...world.scope, requestKey: crypto.randomUUID() })).rejects.toMatchObject(REFUSED);
    await expect(world.api.conclude(world.actor, { ...world.scope, version: 1 })).rejects.toMatchObject({ code: "map_reconciliation_incomplete" });
    expect([await world.stored("tree-a"), await world.stored("tree-b")]).toEqual(before);
  });

  it("shows the latest record and refuses the actions when the current code cannot be read", async () => {
    const world = await twoOpenVersions(null);
    const before = [await world.stored("tree-a"), await world.stored("tree-b")];
    expect(await world.api.get(world.actor, world.scope)).toMatchObject({ reconciliation: { codeTree: "tree-b" } });
    await expect(world.decide("rejected")).rejects.toMatchObject(REFUSED);
    await expect(world.api.conclude(world.actor, { ...world.scope, version: 1 })).rejects.toMatchObject({ code: "map_reconciliation_incomplete" });
    expect([await world.stored("tree-a"), await world.stored("tree-b")]).toEqual(before);
  });

  it("decides, adjusts, retries and concludes after the code returns to an earlier version", async () => {
    const { world, api, actor, scope, current, decideAll } = await returnedToFirstVersion();
    const opened = await api.get(actor, scope);
    expect(opened).toMatchObject({ canDecide: true, reconciliation: { codeTree: "tree-a", state: "open" } });
    const other = await world.dao.read({ ...scope, codeTree: "tree-b" });
    const { linkId, version } = (await current()).proposals.find((item) => item.linkId === world.linkOf("API").id)!;
    const adjusted = await api.adjust(actor, { ...scope, linkId, version, request: "Use Rust", requestKey: crypto.randomUUID() });
    expect(adjusted).toMatchObject({ reconciliationId: opened.reconciliation!.id, state: "queued" });
    await world.dao.finishRun({ id: adjusted.id, state: "failed", reason: "Limite de uso", revision: adjusted.revision });
    await expect(api.retry(actor, { ...scope, requestKey: crypto.randomUUID() })).resolves.toMatchObject({ reconciliationId: opened.reconciliation!.id });
    await world.tick();
    await world.answer({ API: "Rust" });
    await decideAll();
    await expect(api.conclude(actor, { ...scope, version: (await current()).reconciliation.version })).resolves.toMatchObject({ applied: 3, alreadyConcluded: false });
    expect(await world.situation()).toEqual({ state: "settled", pendingTargets: 0 });
    expect((await world.entity("API")).technology).toBe("Rust");
    expect(await world.dao.read({ ...scope, codeTree: "tree-b" })).toEqual(other);
  });
});

async function returnedToFirstVersion() {
  const world = await mapCycleWorld();
  await world.tick();
  await world.answer(FIRST);
  world.newCode("tree-b");
  await world.tick();
  await world.answer(FIRST);
  world.newCode("tree-a");
  await world.tick();
  const authorization = { requireRead: async () => {}, requireOperate: async () => {} } as never;
  const repositories = { requireRead: async () => ({ archived: false }), requireWrite: async () => {} } as never;
  const api = new MapReconciliationController(new MapReconciliationService(world.dao), authorization, repositories, { hostId: "host", agent: "codex", model: "gpt-6.1", effort: "high" }, async () => world.state.tree);
  const actor = { userId: world.setup.ownerId, sessionId: world.setup.sessionId };
  const scope = { taskId: world.setup.taskId, projectId: world.setup.project.id };
  const current = async () => (await world.current())!;
  const decideAll = async () => {
    for (const { linkId, version } of (await current()).proposals) await api.decide(actor, { ...scope, linkId, version, decision: "accepted" });
  };
  return { world, api, actor, scope, current, decideAll };
}
