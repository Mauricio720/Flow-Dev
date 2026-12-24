import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { comprehensionSetup } from "./comprehension-support";
import { comprehensionExperiences, comprehensionRequests } from "../src/infra/database/schema";

let close: (() => Promise<void>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });

describe("ComprehensionDao", () => {
  it("returns one active request id for simultaneous enqueue calls", async () => {
    const setup = await comprehensionSetup();
    close = setup.close;
    const [left, right] = await Promise.all([setup.dao.enqueueText(setup.textRequest), setup.dao.enqueueText(setup.textRequest)]);
    expect(left.id).toBe(right.id);
    expect(await setup.dao.latestRequests(left.experienceId)).toHaveLength(1);
  });

  it("cancels queued requests but leaves running requests unchanged", async () => {
    const setup = await comprehensionSetup();
    close = setup.close;
    const queued = await setup.dao.enqueueText(setup.textRequest);
    expect((await setup.dao.cancelQueued(queued.id))?.state).toBe("cancelled");
    const next = await setup.dao.enqueueText(setup.textRequest);
    await setup.fixture.database.update(comprehensionRequests).set({ state: "running" }).where(eq(comprehensionRequests.id, next.id));
    expect(await setup.dao.cancelQueued(next.id)).toBeNull();
    expect((await setup.dao.findRequest(next.id))?.state).toBe("running");
  });

  it("returns the active request for the same illustration key", async () => {
    const setup = await comprehensionSetup();
    close = setup.close;
    const text = await setup.dao.enqueueText(setup.textRequest);
    const request = (illustrationKey: string) => setup.dao.enqueueIllustration({ experienceId: text.experienceId, sourceType: "project-guide", sourceRef: "cmVm", illustrationKey, hostId: "casa:ana", requestedBy: setup.fixture.ownerId });
    const first = await request("a");
    const second = await request("b");
    expect(first.id).not.toBe(second.id);
    expect((await request("b")).id).toBe(second.id);
  });

  it("V-05c resolves the five item states from one catalog call", async () => {
    const setup = await comprehensionSetup();
    close = setup.close;
    const hashes = Array.from({ length: 5 }, (_, index) => String(index).repeat(64));
    const refs = hashes.map((_, index) => `ref-${index}`);
    const generating = await setup.dao.enqueueText({ ...setup.textRequest, sourceHash: hashes[1]!, sourceRef: refs[1]! });
    const ready = await setup.dao.enqueueText({ ...setup.textRequest, sourceHash: hashes[2]!, sourceRef: refs[2]! });
    await setup.fixture.database.update(comprehensionRequests).set({ state: "ready" }).where(eq(comprehensionRequests.id, ready.id));
    await setup.fixture.database.update(comprehensionExperiences).set({ content: { version: 1, units: [], blocks: [] }, agent: "claude", model: "sonnet", effort: "low", generatedAt: new Date() }).where(eq(comprehensionExperiences.id, ready.experienceId));
    await setup.dao.recordOpening({ userId: setup.fixture.ownerId, projectId: setup.fixture.project.id, sourceType: "project-guide", sourceRef: refs[2]! }, ready.experienceId);
    const old = await setup.dao.enqueueText({ ...setup.textRequest, sourceHash: "a".repeat(64), sourceRef: refs[3]! });
    await setup.dao.enqueueText({ ...setup.textRequest, sourceHash: hashes[3]!, sourceRef: refs[3]! });
    await setup.fixture.database.update(comprehensionExperiences).set({ content: { version: 1, units: [], blocks: [] }, agent: "claude", model: "sonnet", effort: "low", generatedAt: new Date() }).where(eq(comprehensionExperiences.id, old.experienceId));
    await setup.dao.recordOpening({ userId: setup.fixture.ownerId, projectId: setup.fixture.project.id, sourceType: "project-guide", sourceRef: refs[3]! }, old.experienceId);
    const failed = await setup.dao.enqueueText({ ...setup.textRequest, sourceHash: hashes[4]!, sourceRef: refs[4]! });
    await setup.fixture.database.update(comprehensionRequests).set({ state: "failed", reason: "provider_failed" }).where(eq(comprehensionRequests.id, failed.id));
    const rows = await setup.dao.states({ projectId: setup.fixture.project.id, userId: setup.fixture.ownerId, sourceType: "project-guide", items: hashes.map((sourceHash, index) => ({ ref: refs[index]!, profile: "skill", sourceHash })) });
    expect(rows.map((row) => ({ current: row.current && { generated: row.current.generated }, opened: row.openedId !== null, request: row.request?.state ?? null }))).toEqual([
      { current: null, opened: false, request: null },
      { current: { generated: false }, opened: false, request: "queued" },
      { current: { generated: true }, opened: true, request: "ready" },
      { current: { generated: false }, opened: true, request: "queued" },
      { current: { generated: false }, opened: false, request: "failed" },
    ]);
  });
});
