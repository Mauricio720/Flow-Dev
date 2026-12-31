import { expect } from "vitest";
import { mapEntities } from "../src/infra/database/schema";
import { mapCaseWorld, NOW, type CaseWorld } from "./application-map-case-support";
import { CHAT_TEXT, ENTITY_NAME, mapState, realCaller, seedPersonMap } from "./application-map-router-support";

export const PROCEDURES = ["view", "history", "chat", "send", "startReading", "retry", "cancel", "confirmRemoval", "discardRemoval", "movePositions"] as const;
export type Procedure = (typeof PROCEDURES)[number];
type Seed = Awaited<ReturnType<typeof seedPersonMap>>;

export function callProcedure(caller: ReturnType<typeof realCaller>, procedure: Procedure, target: Seed & { projectId: string }) {
  const { projectId, removalId: requestId } = target;
  const calls: Record<Procedure, () => Promise<unknown>> = {
    view: () => caller.view({ projectId }),
    history: () => caller.history({ projectId, itemId: target.entityId }),
    chat: () => caller.chat({ projectId }),
    send: () => caller.send({ projectId, requestKey: "novo", message: "Nova mensagem", levelId: null, selected: null }),
    startReading: () => caller.startReading({ projectId, requestKey: "leitura" }),
    retry: () => caller.retry({ projectId, requestId: target.failedId, requestKey: "de-novo" }),
    cancel: () => caller.cancel({ projectId, requestId: target.activeId }),
    confirmRemoval: () => caller.confirmRemoval({ projectId, requestId, listHash: target.listHash }),
    discardRemoval: () => caller.discardRemoval({ projectId, requestId }),
    movePositions: () => caller.movePositions({ projectId, positions: [{ entityId: target.entityId, x: 10, y: 20 }] }),
  };
  return calls[procedure]();
}

export async function procedureWorld(role: "member" | "admin", procedure: Procedure) {
  const world = await mapCaseWorld();
  const userId = world.state[role].id;
  const seed = await seedPersonMap(world, userId, { queued: procedure === "cancel" });
  if (procedure === "startReading") await world.state.database.update(mapEntities).set({ removedAt: NOW });
  return { world, target: { ...seed, projectId: world.project.id }, caller: realCaller(world, userId) };
}

const request = (key: string, fields: object) => ({ requests: expect.arrayContaining([expect.objectContaining({ key, ...fields })]) });

const OUTCOMES: Record<Procedure, { response: (seed: Seed) => unknown; effect: object }> = {
  view: { response: () => expect.objectContaining({ changed: true, revision: 1, readOnlyReason: null, entities: [expect.objectContaining({ name: ENTITY_NAME })] }), effect: {} },
  history: { response: () => expect.objectContaining({ items: [expect.objectContaining({ number: 1, action: "created" })] }), effect: {} },
  chat: { response: (seed) => expect.objectContaining({ messages: [expect.objectContaining({ content: CHAT_TEXT })], removal: expect.objectContaining({ requestId: seed.removalId }) }), effect: {} },
  send: { response: () => expect.objectContaining({ state: "queued", message: "Nova mensagem" }), effect: request("novo", { state: "queued" }) },
  startReading: { response: () => expect.objectContaining({ state: "queued", message: "Montar mapa do projeto" }), effect: request("leitura", { state: "queued" }) },
  retry: { response: () => expect.objectContaining({ state: "queued", message: CHAT_TEXT }), effect: request("de-novo", { state: "queued" }) },
  cancel: { response: () => expect.objectContaining({ state: "cancelled" }), effect: request("ativo", { state: "cancelled" }) },
  confirmRemoval: { response: () => ({ changed: false, revisions: [2] }), effect: { removed: 1, revisions: 2, ...request("remocao", { removalState: "confirmed" }) } },
  discardRemoval: { response: () => undefined, effect: request("remocao", { removalState: "discarded" }) },
  movePositions: { response: () => ({ layout: 1 }), effect: { positions: 1 } },
};

export async function expectAnswer(context: { world: CaseWorld; target: Seed & { projectId: string }; caller: ReturnType<typeof realCaller> }, procedure: Procedure) {
  const before = await mapState(context.world);
  const response = await callProcedure(context.caller, procedure, context.target);
  expect(response).toEqual(OUTCOMES[procedure].response(context.target));
  const { effect } = OUTCOMES[procedure];
  if (Object.keys(effect).length === 0) return expect(await mapState(context.world)).toEqual(before);
  expect(await mapState(context.world)).toMatchObject(effect);
}
