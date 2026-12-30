import { describe, expect, it, vi } from "vitest";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import { INTEGRATION_RESTARTED, IntegrationRestart } from "./integrationRestart";

const integrating = { id: "cycle-1", executeSessionId: "session-1", state: "executing", stepRole: "integrate", pendingAction: null } as ReviewCycleRecord;

function restartOf(cycle: Partial<ReviewCycleRecord>, workerId = "worker-2") {
  const send = vi.fn().mockResolvedValue({ created: true });
  const listForHost = vi.fn().mockResolvedValue([{ ...integrating, ...cycle }]);
  return { send, restart: new IntegrationRestart({ cycles: { listForHost }, messages: { send }, hostId: "host", workerId }) };
}

describe("IntegrationRestart", () => {
  it("V-05m pede para a sessão de integração órfã continuar", async () => {
    const { send, restart } = restartOf({});
    expect(await restart.continueSession("session-1")).toBe(true);
    expect(send).toHaveBeenCalledWith({ sessionId: "session-1", content: INTEGRATION_RESTARTED, requestKey: expect.any(String) });
  });

  it.each([
    ["de outra sessão", {}, "session-9"],
    ["em correção de quebra", { stepRole: "execute" }, "session-1"],
    ["com a etapa já falhada", { state: "failed" }, "session-1"],
    ["com um pedido da operadora pendente", { pendingAction: "stop" }, "session-1"],
  ] as const)("V-05m não retoma o ciclo %s", async (_label, cycle, sessionId) => {
    const { send, restart } = restartOf(cycle as Partial<ReviewCycleRecord>);
    expect(await restart.continueSession(sessionId)).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });

  it("V-05m usa uma chave por reinício, para pedir de novo no reinício seguinte e não repetir no mesmo", async () => {
    const first = restartOf({}, "worker-2");
    const again = restartOf({}, "worker-2");
    const next = restartOf({}, "worker-3");
    for (const { restart } of [first, again, next]) await restart.continueSession("session-1");
    const keys = [first, again, next].map(({ send }) => send.mock.calls[0]![0].requestKey);
    expect(keys[0]).toBe(keys[1]);
    expect(keys[2]).not.toBe(keys[0]);
  });
});
