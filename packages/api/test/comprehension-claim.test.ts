import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { comprehensionSetup } from "./comprehension-support";
import { comprehensionRequests } from "../src/infra/database/schema";
import { DrizzleComprehensionWorkerDao } from "../src/infra/database/dao/comprehension/drizzleComprehensionWorkerDao";

let close: (() => Promise<void>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });

describe("ComprehensionWorkerDao claim", () => {
  it("leases one text request to its host and keeps illustration independent", async () => {
    const setup = await comprehensionSetup();
    close = setup.close;
    const worker = new DrizzleComprehensionWorkerDao(setup.fixture.database);
    const text = await setup.dao.enqueueText(setup.textRequest);
    const secondText = await setup.dao.enqueueText({ ...setup.textRequest, sourceHash: "d".repeat(64), sourceRef: "c2Vjb25k" });
    const illustration = await setup.dao.enqueueIllustration({ experienceId: text.experienceId, sourceType: "project-guide", sourceRef: "cmVm", illustrationKey: "image", hostId: "casa:ana", requestedBy: setup.fixture.ownerId });
    expect(await worker.claim({ hostId: "notebook:ana", kind: "text" })).toBeNull();
    const claims = await Promise.all([worker.claim({ hostId: "casa:ana", kind: "text" }), worker.claim({ hostId: "casa:ana", kind: "text" })]);
    const claimed = claims.find((claim) => claim !== null);
    expect(claims.filter(Boolean)).toHaveLength(1);
    expect(claimed).toMatchObject({ requestId: text.id, hostId: "casa:ana", fence: 1, attempts: 1, files: [{ path: "SKILL.md", text: "Do this." }] });
    expect((await setup.dao.findRequest(secondText.id))?.state).toBe("queued");
    expect((await worker.claim({ hostId: "casa:ana", kind: "illustration" }))?.requestId).toBe(illustration.id);
  });

  it("leaves the single tasks of a plan for last", async () => {
    const setup = await comprehensionSetup();
    close = setup.close;
    const worker = new DrizzleComprehensionWorkerDao(setup.fixture.database);
    const request = (sourceHash: string, sourceRef: string) => setup.dao.enqueueText({ ...setup.textRequest, sourceType: "work-document", sourceHash: sourceHash.repeat(64), sourceRef });
    await request("e", "task:t1:a1");
    const set = await request("f", "tasks:t1");
    const claim = await worker.claim({ hostId: setup.textRequest.hostId, kind: "text" });
    expect(claim?.requestId).toBe(set.id);
  });

  it("requeues only the first retry and rejects a stale fence", async () => {
    const setup = await comprehensionSetup();
    close = setup.close;
    const worker = new DrizzleComprehensionWorkerDao(setup.fixture.database);
    const request = await setup.dao.enqueueText(setup.textRequest);
    const first = await worker.claim({ hostId: "casa:ana", kind: "text" });
    expect(first?.requestId).toBe(request.id);
    if (!first) return;
    expect(await worker.requeue(first)).toBe(true);
    const second = await worker.claim({ hostId: "casa:ana", kind: "text" });
    expect(second?.fence).toBe(2);
    if (!second) return;
    expect(await worker.requeue(first)).toBe(false);
    expect(await worker.requeue(second)).toBe(true);
    const stored = await setup.dao.findRequest(request.id);
    expect(stored?.state).toBe("failed");
    expect(stored?.reason).toBe("interrupted");
  });

  it("V-09a delivers only one of two simultaneous claims for the same host", async () => {
    const setup = await comprehensionSetup();
    close = setup.close;
    const worker = new DrizzleComprehensionWorkerDao(setup.fixture.database);
    const rounds = await Promise.all(Array.from({ length: 5 }, async (_, index) => {
      const hostId = `casa:ana:${index}`;
      const requests = await Promise.all([0, 1].map((requestIndex) => setup.dao.enqueueText({ ...setup.textRequest, hostId, sourceHash: `${index}${requestIndex}`.padEnd(64, "a"), sourceRef: `cmVm${index}${requestIndex}` })));
      const claims = await Promise.all([worker.claim({ hostId, kind: "text" }), worker.claim({ hostId, kind: "text" })]);
      return { claims, requests };
    }));
    for (const { claims, requests } of rounds) {
      expect(claims.filter(Boolean)).toHaveLength(1);
      const states = await Promise.all(requests.map(async (request) => (await setup.dao.findRequest(request.id))?.state));
      expect(states.filter((state) => state === "running")).toHaveLength(1);
      expect(states.filter((state) => state === "queued")).toHaveLength(1);
    }
  });
});
