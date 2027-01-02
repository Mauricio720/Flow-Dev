import { afterEach, describe, expect, it } from "vitest";
import { closeMapCycle } from "./map-cycle-support";
import { attemptedTwice, decidedVersion, FIRST } from "./map-proposal-carry-over-support";

afterEach(closeMapCycle);

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;
describe("map proposal carry over between code versions", () => {
  it("V-08e asks again only for the target whose proposal changed", async () => {
    const world = await decidedVersion();
    expect(world.dataFiles[1]).toContain("Manter como está");
    expect(world.dataFiles[1]!.split("## Decisões anteriores")[1]!.split("## Esquema JSON")[0]).not.toMatch(UUID);
    await world.answer({ ...FIRST, API: "Rust" });
    expect(await world.proposal("API")).toMatchObject({ decision: null });
    expect(await world.proposal("Banco")).toMatchObject({ decision: "rejected", decisionReason: "Manter como está" });
    expect(await world.proposal("Worker")).toMatchObject({ decision: "accepted" });
    expect((await world.latest()).reconciliation.state).toBe("open");
    expect(await world.situation()).toEqual({ state: "pending", pendingTargets: 1 });
  });

  it("V-08f concludes alone, without a new revision, when every decision is kept", async () => {
    const world = await decidedVersion();
    const [revision, api] = [await world.revision(), await world.entity("API")];
    await world.answer(FIRST);
    expect((await world.latest()).reconciliation).toMatchObject({ codeTree: "tree-b", state: "concluded", revisionFrom: revision, revisionTo: revision });
    expect(await world.revision()).toBe(revision);
    expect((await world.entity("API")).version).toBe(api.version);
    expect(await world.situation()).toEqual({ state: "settled", pendingTargets: 0 });
  });

  it("V-08f reopens accepted changes that never reached the map instead of concluding", async () => {
    const world = await decidedVersion({ concluded: false });
    await world.answer(FIRST);
    expect(await world.proposal("API")).toMatchObject({ decision: null });
    expect(await world.proposal("Banco")).toMatchObject({ decision: "rejected" });
    expect((await world.latest()).reconciliation.state).toBe("open");
    expect(await world.revisions()).toHaveLength(0);
  });

  it("V-08g keeps a result read after the code changed out of the new code", async () => {
    const world = await decidedVersion();
    world.state.tree = "tree-c";
    await world.answer(FIRST);
    expect((await world.latest()).reconciliation).toMatchObject({ codeTree: "tree-b", state: "open" });
    expect(await world.current()).toBeNull();
    expect(await world.situation()).toEqual({ state: "preparing", pendingTargets: 3 });
    await world.tick();
    expect(await world.current()).toBeNull();
    world.newCode("tree-c");
    await world.tick();
    expect((await world.current())!.run).toMatchObject({ state: "generating" });
    await world.answer(FIRST);
    expect((await world.current())!.reconciliation.state).toBe("concluded");
  });

  it("V-08e falls back to the last decided version when the one between has no proposal", async () => {
    const world = await decidedVersion();
    const failed = (await world.current())!.run!;
    await world.dao.finishRun({ id: failed.id, state: "failed", reason: "Limite de uso", revision: failed.revision });
    world.newCode("tree-c");
    await world.tick();
    await world.answer(FIRST);
    expect((await world.latest()).reconciliation).toMatchObject({ codeTree: "tree-c", state: "concluded" });
    expect(await world.proposal("Banco")).toMatchObject({ decision: "rejected", decisionReason: "Manter como está" });
  });

  it("V-08f concludes alone when the kept proposals arrive in two attempts", async () => {
    const world = await decidedVersion();
    const revision = await world.revision();
    await attemptedTwice(world, async () => {});
    expect((await world.latest()).reconciliation).toMatchObject({ codeTree: "tree-b", state: "concluded", revisionFrom: revision, revisionTo: revision });
    expect(await world.revision()).toBe(revision);
    expect(await world.situation()).toEqual({ state: "settled", pendingTargets: 0 });
  });

  it("V-08f waits for the click when a decision was taken by hand in this version", async () => {
    const world = await decidedVersion();
    await attemptedTwice(world, async () => { await world.decide("Banco", "rejected", "Manter como está"); });
    expect((await world.latest()).reconciliation.state).toBe("open");
    await world.conclude();
    expect((await world.latest()).reconciliation.state).toBe("concluded");
  });
});
