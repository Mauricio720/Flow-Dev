import { describe, expect, it } from "vitest";
import type { PlanView } from "./planContract";
import { runSessionId, sessionPauseNotice } from "./planRunModel";

const REASON = "A Sessão 1 terminou com tarefas não concluídas: 03.";

function viewWith(run: Partial<NonNullable<PlanView["run"]>>): PlanView {
  const item = { id: "item-1", latestSessionId: "session-1" };
  return { run: { state: "paused", reason: REASON, pausedBy: null, currentItemId: "item-1", revision: 2, ...run }, items: [item] } as unknown as PlanView;
}

describe("sessionPauseNotice", () => {
  it("tells the session that caused the pause why the plan stopped", () => {
    expect(sessionPauseNotice(viewWith({}), "session-1")).toBe(`Execução do plano pausada: ${REASON}`);
  });

  it("stays silent for another session, a running plan or a pause without reason", () => {
    expect(sessionPauseNotice(viewWith({}), "session-2")).toBeNull();
    expect(sessionPauseNotice(viewWith({ state: "running" }), "session-1")).toBeNull();
    expect(sessionPauseNotice(viewWith({ reason: null }), "session-1")).toBeNull();
    expect(sessionPauseNotice(null, "session-1")).toBeNull();
  });
});

describe("runSessionId", () => {
  it("points to the session of the current item while the plan has not completed", () => {
    expect(runSessionId(viewWith({ state: "running" }))).toBe("session-1");
    expect(runSessionId(viewWith({ state: "completed" }))).toBeNull();
    expect(runSessionId(viewWith({ currentItemId: null }))).toBeNull();
    expect(runSessionId(null)).toBeNull();
  });
});
