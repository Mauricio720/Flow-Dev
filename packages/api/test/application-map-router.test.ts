import "./application-map-router-member-cases";
import { describe, expect, it, vi } from "vitest";
import type { SessionPrincipal } from "../src/context";
import type { ApplicationMapController } from "../src/controllers/applicationMapController";
import { createApplicationMapRouter } from "../src/routers/applicationMap";

const projectId = "00000000-0000-4000-8000-000000000001";
const requestId = "00000000-0000-4000-8000-000000000002";
const itemId = "00000000-0000-4000-8000-000000000003";
const actor = { userId: "00000000-0000-4000-8000-000000000004" } as SessionPrincipal;

describe("application map router", () => {
  it("V-08a exposes the ten procedures through authenticated calls", async () => {
    const methods = Object.fromEntries(["view", "history", "chatRead", "send", "startReading", "retry", "cancel", "confirmRemoval", "discardRemoval", "movePositions"].map((method) => [method, vi.fn(async () => ({ method }))]));
    const controller = methods as unknown as ApplicationMapController;
    const caller = createApplicationMapRouter(controller).createCaller({ principal: actor, requestId: "router-test" });
    expect((await caller.view({ projectId })).changed).toBeUndefined();
    await caller.history({ projectId, itemId });
    await caller.chat({ projectId });
    await caller.send({ projectId, requestKey: "key", message: "Mapa", levelId: null, selected: null });
    await caller.startReading({ projectId, requestKey: "leitura" });
    await caller.retry({ projectId, requestId, requestKey: "retry" });
    await caller.cancel({ projectId, requestId });
    await caller.confirmRemoval({ projectId, requestId, listHash: "hash" });
    await caller.discardRemoval({ projectId, requestId });
    await caller.movePositions({ projectId, positions: [{ entityId: itemId, x: 1, y: 2 }] });
    expect(Object.values(methods).every((method) => method.mock.calls.length === 1)).toBe(true);
  });

  it("V-08l rejects calls without a session", async () => {
    const caller = createApplicationMapRouter({ view: vi.fn() } as never).createCaller({ principal: null, requestId: "anonymous" });
    await expect(caller.view({ projectId })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("V-08g validates message and position boundaries at the router", async () => {
    const send = vi.fn(async () => ({ accepted: true }));
    const movePositions = vi.fn(async () => ({ accepted: true }));
    const caller = createApplicationMapRouter({ send, movePositions } as never).createCaller({ principal: actor, requestId: "limits" });
    const input = { projectId, requestKey: "key", message: "x".repeat(4000), levelId: null, selected: null };
    await expect(caller.send(input)).resolves.toEqual({ accepted: true });
    for (const message of ["", "x".repeat(4001)]) {
      await expect(caller.send({ ...input, message })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    }
    const position = { entityId: itemId, x: 1, y: 2 };
    await expect(caller.movePositions({ projectId, positions: Array.from({ length: 50 }, () => position) })).resolves.toEqual({ accepted: true });
    for (const count of [0, 51]) {
      await expect(caller.movePositions({ projectId, positions: Array.from({ length: count }, () => position) })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    }
    expect(send).toHaveBeenCalledTimes(1);
    expect(movePositions).toHaveBeenCalledTimes(1);
  });
});
