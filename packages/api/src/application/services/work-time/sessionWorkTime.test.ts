import { describe, expect, it } from "vitest";
import type { SessionActivity } from "../../database/dao/workTimeDao";
import type { TerminalEventKind } from "../../terminal/terminalEventKind";
import type { TerminalSessionStatus } from "../../terminal/terminalSessionStatus";
import { SWITCH_OLD_NOTE } from "../agent-accounts/accountSwitchCopy";
import { sessionWorkTime } from "./sessionWorkTime";

const sessionId = "s1";
const MINUTE = 60_000;
const at = (minute: number) => new Date(Date.UTC(2026, 11, 23, 9, minute));
const events = (...marks: Array<[number, TerminalEventKind]>) => marks.map(([minute, kind]) => ({ sessionId, kind, at: at(minute) }));
const note = (minute: number, content: string) => ({ sessionId, content, at: at(minute) });
const request = (from: number, to: number | null, status: string) => ({ sessionId, status, createdAt: at(from), answeredAt: to === null ? null : at(to) });

function minutesOf(activity: Partial<SessionActivity>, status: TerminalSessionStatus = "ended", now = at(600)) {
  return sessionWorkTime({ status, activity: { events: [], replies: [], notes: [], requests: [], ...activity }, now }).ms / MINUTE;
}

describe("sessionWorkTime", () => {
  it("counts each turn and leaves out the wait for the next prompt", () => {
    expect(minutesOf({ events: events([0, "started"], [0, "prompt"], [5, "command"], [10, "waiting"], [70, "prompt"], [75, "waiting"], [200, "ended"]) })).toBe(15);
  });

  it("discounts the ten minutes a question waited for its answer", () => {
    expect(minutesOf({ events: events([0, "prompt"], [30, "waiting"]), requests: [request(5, 15, "answered")] })).toBe(20);
  });

  it("discounts two simultaneous requests only once", () => {
    expect(minutesOf({ events: events([0, "prompt"], [30, "waiting"]), requests: [request(5, 15, "answered"), request(10, 20, "answered")] })).toBe(15);
  });

  it("stops counting while a question is pending", () => {
    expect(minutesOf({ events: events([0, "prompt"]), requests: [request(8, null, "pending")] }, "asking", at(60))).toBe(8);
  });

  it.each([
    "Limite de uso da conta Pessoal atingido",
    "Sessão interrompida às 10:35. Envie uma mensagem para retomar.",
    "Interrompido por você",
  ])("stops at the last activity before '%s' and counts again after the resume", (content) => {
    expect(minutesOf({ events: events([0, "prompt"], [4, "command"], [300, "prompt"], [310, "waiting"]), replies: [{ sessionId, at: at(6) }], notes: [note(200, content)] })).toBe(16);
  });

  it("ignores a late command recorded after the interruption until the next prompt", () => {
    expect(minutesOf({ events: events([0, "prompt"], [4, "command"], [6, "command"], [300, "prompt"], [301, "waiting"]), notes: [note(5, "Interrompido por você")] })).toBe(5);
  });

  it("stops at the last activity when the account limit moves the work to another session", () => {
    expect(minutesOf({ events: events([0, "prompt"], [4, "command"], [30, "ended"]), notes: [note(20, SWITCH_OLD_NOTE)] })).toBe(4);
  });

  it("does not stop at system notes that are not interruptions", () => {
    expect(minutesOf({ events: events([0, "prompt"], [10, "waiting"]), notes: [note(5, "Outra nota do sistema")] })).toBe(10);
  });

  it("counts a running session up to the reading and says that it is working", () => {
    const activity = { events: events([0, "prompt"], [3, "command"]), replies: [], notes: [], requests: [] };
    expect(sessionWorkTime({ status: "running", activity, now: at(12) })).toEqual({ ms: 12 * MINUTE, working: true });
  });

  it("ends a turn without a recorded end at its last activity", () => {
    expect(minutesOf({ events: events([0, "prompt"], [7, "command"]) }, "interrupted")).toBe(7);
  });

  it("has no time for a session that never recorded activity", () => {
    expect(minutesOf({ notes: [note(1, "Falha ao abrir")] }, "launch_failed")).toBe(0);
  });
});
